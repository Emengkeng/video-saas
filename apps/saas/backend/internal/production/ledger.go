package production

import (
	"context"
	"errors"
	"fmt"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"go.mongodb.org/mongo-driver/mongo/readconcern"
	"go.mongodb.org/mongo-driver/mongo/writeconcern"
	"os"
	"time"
)

var unchanged = errors.New("unchanged")

type operation struct {
	ConfirmedBy  primitive.ObjectID `json:"-"`
	Trace        string             `json:"-"`
	ID           primitive.ObjectID `json:"id" bson:"_id"`
	Tenant       primitive.ObjectID `json:"-" bson:"tenant"`
	Actor        primitive.ObjectID `json:"-" bson:"actor"`
	Key          string             `json:"-" bson:"key"`
	Environment  string             `json:"environment" bson:"environment"`
	Request      Request            `json:"request"`
	Input        payload            `json:"-"`
	Choices      []choice           `json:"routes"`
	Ceiling      int64              `json:"reservationCredits"`
	State        string             `json:"status"`
	Index        int                `json:"attemptIndex"`
	Selected     *choice            `json:"selected,omitempty"`
	AccountVoice string             `json:"-"`
	Charged      int64              `json:"chargedCredits"`
	Released     int64              `json:"releasedCredits"`
	Expires      time.Time          `json:"expiresAt"`
	Started      time.Time          `json:"startedAt,omitempty"`
	Due          time.Time          `json:"-"`
	Remote       string             `json:"-"`
	Output       string             `json:"output,omitempty"`
	History      []entry            `json:"history"`
	Version      int64              `json:"-"`
}
type entry struct {
	Trace    string    `json:"-"`
	At       time.Time `json:"at"`
	Event    string    `json:"event"`
	Route    string    `json:"route,omitempty"`
	Remote   string    `json:"-"`
	Amount   int64     `json:"credits"`
	Evidence string    `json:"-"`
}

func (o *operation) log(event string, credits int64, note string) {
	route := ""
	if o.Selected != nil {
		route = o.Selected.ID
	}
	o.History = append(o.History, entry{o.Trace, time.Now().UTC(), event, route, o.Remote, credits, note})
}

type generation struct {
	films                   *mongo.Collection
	quota                   int64
	env                     string
	db                      *mongo.Database
	ops, providers, budgets *mongo.Collection
	engine                  executor
}

func openGeneration(ctx context.Context, db *mongo.Database) (*generation, error) {
	env := os.Getenv("GENERATION_MODE")
	if env == "" || env == "off" {
		return nil, nil
	}
	if env != "live" && env != "simulate" {
		return nil, errors.New("unsupported GENERATION_MODE")
	}
	g := &generation{env: env, db: db, engine: newExecutor(env)}
	g.ops = db.Collection("generationOperations")
	g.providers = db.Collection("generationRoutes")
	g.budgets = db.Collection("generationBudgets")
	for _, spec := range []struct {
		collection *mongo.Collection
		required   bson.A
		properties bson.M
	}{
		{g.ops, bson.A{"tenant", "actor", "environment", "key", "state", "ceiling", "version", "choices", "history", "due"}, bson.M{"tenant": bson.M{"bsonType": "objectId"}, "state": bson.M{"enum": bson.A{"quoted", "reserved", "submitting", "polling", "review", "settled", "released"}}, "ceiling": bson.M{"minimum": 1}, "due": bson.M{"bsonType": "date"}}},
		{g.providers, bson.A{"id", "environment", "model", "enabled", "revision", "credits", "micros"}, bson.M{"credits": bson.M{"minimum": 1}, "micros": bson.M{"minimum": 1}, "active": bson.M{"minimum": 0}}},
		{g.budgets, bson.A{"used"}, bson.M{"used": bson.M{"minimum": 0, "bsonType": "long"}}},
	} {
		v := bson.M{"$jsonSchema": bson.M{"bsonType": "object", "required": spec.required, "properties": spec.properties}}
		name := spec.collection.Name()
		err := db.CreateCollection(ctx, name, options.CreateCollection().SetValidator(v))
		if err != nil {
			var cmd mongo.CommandError
			if !errors.As(err, &cmd) || cmd.Code != 48 {
				return nil, err
			}
			if err = db.RunCommand(ctx, bson.D{{Key: "collMod", Value: name}, {Key: "validator", Value: v}}).Err(); err != nil {
				return nil, err
			}
		}
	}
	_, err := g.ops.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "environment", Value: 1}, {Key: "tenant", Value: 1}, {Key: "key", Value: 1}}, Options: options.Index().SetUnique(true)},
		{Keys: bson.D{{Key: "environment", Value: 1}, {Key: "state", Value: 1}, {Key: "due", Value: 1}}},
	})
	if err != nil {
		return nil, err
	}
	_, err = g.providers.Indexes().CreateOne(ctx, mongo.IndexModel{Keys: bson.D{{Key: "environment", Value: 1}, {Key: "id", Value: 1}}, Options: options.Index().SetUnique(true)})
	if err != nil {
		return nil, err
	}
	return g, g.openExports(ctx)
}
func (g *generation) quote(ctx context.Context, s *Service, t, u primitive.ObjectID, key string, r Request) (operation, error) {
	var o operation
	if !keyPattern.MatchString(key) {
		return o, rejected
	}
	filter := bson.M{"tenant": t, "environment": g.env, "key": key}
	lookup := func() error {
		err := g.ops.FindOne(ctx, filter).Decode(&o)
		if err == nil && o.Request != r {
			return conflict
		}
		return err
	}
	if err := lookup(); !errors.Is(err, mongo.ErrNoDocuments) {
		return o, err
	}
	p, err := s.input(ctx, t, r)
	if err != nil {
		return o, err
	}
	now := time.Now().UTC()
	choices, err := g.routes(ctx, r, p, now)
	if err != nil {
		return o, err
	}
	o = operation{ID: primitive.NewObjectID(), Environment: g.env, Tenant: t, Actor: u, Key: key, Request: r, Input: p, Choices: choices, State: "quoted", Expires: now.Add(10 * time.Minute)}
	for _, c := range choices {
		if c.Price > o.Ceiling {
			o.Ceiling = c.Price
		}
	}
	o.log("quoted", o.Ceiling, "")
	_, err = g.ops.InsertOne(ctx, o)
	if mongo.IsDuplicateKeyError(err) {
		err = lookup()
	}
	return o, err
}
func (g *generation) filter(t, id primitive.ObjectID) bson.M {
	return bson.M{"_id": id, "tenant": t, "environment": g.env}
}
func (g *generation) change(ctx context.Context, t, id primitive.ObjectID, fn func(mongo.SessionContext, *operation) error) (operation, error) {
	var o operation
	session, err := g.db.Client().StartSession()
	if err != nil {
		return o, err
	}
	defer session.EndSession(ctx)
	_, err = session.WithTransaction(ctx, func(tx mongo.SessionContext) (any, error) {
		o = operation{}
		filter := g.filter(t, id)
		if err := g.ops.FindOne(tx, filter).Decode(&o); err != nil {
			return nil, err
		}
		if err := fn(tx, &o); err != nil {
			if errors.Is(err, unchanged) {
				return nil, nil
			}
			return nil, err
		}
		filter["version"] = o.Version
		o.Version++
		res, err := g.ops.ReplaceOne(tx, filter, o)
		if err == nil && res.MatchedCount != 1 {
			err = conflict
		}
		return nil, err
	}, options.Transaction().SetReadConcern(readconcern.Snapshot()).SetWriteConcern(writeconcern.Majority()))
	return o, err
}

// A live hold removes purchased credits from available funds. Never restore expiring
// subscription credits into a later billing period. Simulations have isolated funds.
func (g *generation) wallet(tx mongo.SessionContext, t primitive.ObjectID, delta int64) error {
	if delta == 0 {
		return nil
	}
	field := "purchasedCredits"
	tenants := g.db.Collection("tenants")
	if g.env == "simulate" {
		field = "simulationCredits"
		_, err := tenants.UpdateOne(tx, bson.M{"_id": t, field: bson.M{"$exists": false}}, bson.M{"$set": bson.M{field: int64(10000)}})
		if err != nil {
			return err
		}
	}
	filter := bson.M{"_id": t}
	if delta < 0 {
		filter[field] = bson.M{"$gte": -delta}
		filter["isActive"] = true
	}
	res, err := tenants.UpdateOne(tx, filter, bson.M{"$inc": bson.M{field: delta}})
	if err == nil && res.MatchedCount != 1 {
		return noFunds
	}
	return err
}
func (g *generation) confirm(ctx context.Context, t, id, user primitive.ObjectID, amount int64) (operation, error) {
	return g.change(ctx, t, id, func(tx mongo.SessionContext, o *operation) error {
		if o.Ceiling != amount {
			return conflict
		}
		if o.State != "quoted" {
			return unchanged
		}
		if time.Now().After(o.Expires) {
			return conflict
		}
		if err := g.wallet(tx, t, -amount); err != nil {
			return err
		}
		o.State = "reserved"
		o.Due = time.Now().UTC()
		o.ConfirmedBy = user
		o.log("reserved", amount, "")
		return nil
	})
}
func (g *generation) deployFilter(id string) bson.M { return bson.M{"id": id, "environment": g.env} }

// Claim the attempt and budget atomically before any network submission.
func (g *generation) begin(tx mongo.SessionContext, o *operation, now time.Time) error {
	for collection, filter := range map[string]bson.M{"tenant_memberships": {"tenantId": o.Tenant, "userId": o.ConfirmedBy, "role": "owner"}, "users": {"_id": o.ConfirmedBy, "isActive": true}, "tenants": {"_id": o.Tenant, "isActive": true}} {
		err := g.db.Collection(collection).FindOne(tx, filter).Err()
		if errors.Is(err, mongo.ErrNoDocuments) {
			return g.close(tx, o, 0, "authorization revoked")
		}
		if err != nil {
			return err
		}
	}
	for o.Index < len(o.Choices) {
		c := o.Choices[o.Index]
		o.Index++
		var d deployment
		err := g.providers.FindOne(tx, g.deployFilter(c.ID)).Decode(&d)
		if errors.Is(err, mongo.ErrNoDocuments) {
			continue
		}
		if err != nil {
			return err
		}
		ok, err := g.fits(tx, d, c.Cost, now)
		if err != nil {
			return err
		}
		if d.Revision != c.Revision || !eligible(d, o.Request, o.Input, now) || !ok {
			continue
		}
		for key := range g.windows(d, now) {
			_, err = g.budgets.UpdateOne(tx, bson.M{"_id": key}, bson.M{"$inc": bson.M{"used": c.Cost}}, options.Update().SetUpsert(true))
			if err != nil {
				return err
			}
		}
		_, err = g.providers.UpdateOne(tx, g.deployFilter(d.ID), bson.M{"$inc": bson.M{"active": 1}})
		if err != nil {
			return err
		}
		o.Trace = ""
		o.Selected = &c
		o.Started = now
		o.Remote = ""
		o.AccountVoice = d.Voices[o.Input.Voice]
		o.State = "submitting"
		o.Due = now.Add(4 * time.Minute)
		o.log("submitting", c.Price, "")
		return nil
	}
	return g.close(tx, o, 0, "no eligible fallback")
}
func (g *generation) close(tx mongo.SessionContext, o *operation, charged int64, note string) error {
	o.Charged = charged
	o.Released = o.Ceiling - charged
	if err := g.wallet(tx, o.Tenant, o.Released); err != nil {
		return err
	}
	o.State = "released"
	if charged > 0 {
		o.State = "settled"
		o.log("settled", charged, note)
	}
	if o.Released > 0 {
		o.log("released", o.Released, note)
	}
	return nil
}
func (g *generation) finish(tx mongo.SessionContext, o *operation, success, retry bool, note string) error {
	c := o.Selected
	change := bson.M{"active": -1}
	update := bson.M{"$inc": change}
	if success {
		change["success"] = 1
	} else {
		change["failure"] = 1
		update["$set"] = bson.M{"holdUntil": time.Now().UTC().Add(time.Minute)}
		for key := range g.windows(deployment{Route: Route{ID: c.ID}}, o.Started) {
			result, err := g.budgets.UpdateOne(tx, bson.M{"_id": key, "used": bson.M{"$gte": c.Cost}}, bson.M{"$inc": bson.M{"used": -c.Cost}})
			if err != nil {
				return err
			}
			if result.MatchedCount != 1 {
				return fmt.Errorf("missing reservation")
			}
		}
	}
	res, err := g.providers.UpdateOne(tx, g.deployFilter(c.ID), update)
	if err != nil {
		return err
	}
	if res.MatchedCount != 1 {
		return conflict
	}
	if success {
		return g.close(tx, o, c.Price, note)
	}
	o.log("not_charged", 0, note)
	if retry && o.Index < len(o.Choices) {
		o.State = "reserved"
		o.Due = time.Now().UTC()
		o.Selected = nil
		o.Remote = ""
		return nil
	}
	return g.close(tx, o, 0, note)
}
