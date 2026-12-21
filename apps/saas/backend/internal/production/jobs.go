package production

import (
	"context"
	"errors"
	"log/slog"
	"os"
	"path/filepath"
	"time"

	"github.com/redis/go-redis/v9"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"go.mongodb.org/mongo-driver/mongo/writeconcern"
	"lastsaas/pkg/productionqueue"
)

type Job struct {
	Story    *story `json:"story,omitempty" bson:"story,omitempty"`
	Board    *board `json:"board,omitempty" bson:"board,omitempty"`
	Approved bool   `json:"approved,omitempty" bson:"approved,omitempty"`

	ID        primitive.ObjectID `bson:"_id" json:"id"`
	Tenant    primitive.ObjectID `bson:"tenantId" json:"-"`
	User      primitive.ObjectID `bson:"userId" json:"-"`
	Key       string             `bson:"key" json:"-"`
	Revision  string             `bson:"revision" json:"revision"`
	Mode      string             `bson:"mode" json:"mode"`
	Clips     int                `bson:"clips" json:"clips"`
	Status    string             `bson:"status" json:"status"`
	Stage     string             `bson:"stage" json:"stage"`
	Completed []string           `bson:"completed" json:"completedStages"`
	Created   time.Time          `bson:"created" json:"createdAt"`
	Updated   time.Time          `bson:"updated" json:"updatedAt"`
	// Embedded transactional outbox. Terminal records have no due date.
	Due   *time.Time         `bson:"dispatchAt,omitempty" json:"-"`
	Lease primitive.ObjectID `bson:"lease,omitempty" json:"-"`
}

type Service struct {
	gen    *generation
	jobs   *mongo.Collection
	actors *mongo.Collection
	series *mongo.Collection
	client *redis.Client
	root   string
}

// Open applies the additive, repeatable P02 migration before enabling routes.
func Open(ctx context.Context, database *mongo.Database, client *redis.Client, root string) (*Service, error) {
	if !filepath.IsAbs(root) {
		return nil, errors.New("MEDIA_ROOT must be absolute")
	}
	if st, err := os.Lstat(root); err != nil || !st.IsDir() {
		return nil, errors.New("MEDIA_ROOT must be an existing private directory")
	}
	const name = "productionJobs"
	props := bson.M{}
	for _, field := range []string{"_id", "tenantId", "userId", "lease"} {
		props[field] = bson.M{"bsonType": "objectId"}
	}
	for _, field := range []string{"created", "updated", "dispatchAt"} {
		props[field] = bson.M{"bsonType": "date"}
	}
	stages := bson.A{"assemble", "plan", "dialogue", "cut", "storyboard"}
	props["approved"] = bson.M{"bsonType": "bool"}
	props["story"] = bson.M{"bsonType": "object", "required": bson.A{"series", "script", "provider"}}
	props["board"] = bson.M{"bsonType": "object", "required": bson.A{"shots", "seconds", "cameras"}}
	props["stage"] = bson.M{"enum": stages}
	props["completed"] = bson.M{"bsonType": "array", "items": bson.M{"enum": stages}, "uniqueItems": true}
	props["status"] = bson.M{"enum": bson.A{"queued", "running", "completed", "failed"}}
	props["mode"] = bson.M{"enum": bson.A{"assembly", "directed", "storyboard"}}
	props["revision"] = bson.M{"bsonType": "string", "pattern": revisionID.String()}
	props["key"] = bson.M{"bsonType": "string", "pattern": keyPattern.String()}
	props["clips"] = bson.M{"bsonType": "int", "minimum": 1, "maximum": 75}
	validator := bson.M{"$jsonSchema": bson.M{"bsonType": "object", "properties": props, "required": bson.A{"_id", "tenantId", "userId", "key", "revision", "mode", "clips", "status", "stage", "completed", "created", "updated"}}}
	err := database.CreateCollection(ctx, name, options.CreateCollection().SetValidator(validator))
	if err != nil {
		var cmd mongo.CommandError
		if !errors.As(err, &cmd) || cmd.Code != 48 {
			return nil, err
		}
		if err = database.RunCommand(ctx, bson.D{{Key: "collMod", Value: name}, {Key: "validator", Value: validator}}).Err(); err != nil {
			return nil, err
		}
	}
	jobs := database.Collection(name, options.Collection().SetWriteConcern(writeconcern.Majority()))
	_, err = jobs.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "tenantId", Value: 1}, {Key: "key", Value: 1}}, Options: options.Index().SetUnique(true)},
		{Keys: bson.D{{Key: "dispatchAt", Value: 1}}, Options: options.Index().SetSparse(true)},
	})
	if err != nil {
		return nil, err
	}
	series, err := seriesStore(ctx, database)
	if err != nil {
		return nil, err
	}
	actors, err := actorStore(ctx, database)
	if err != nil {
		return nil, err
	}
	gen, err := openGeneration(ctx, database)
	if err != nil {
		return nil, err
	}
	return &Service{gen: gen, jobs: jobs, actors: actors, series: series, client: client, root: root}, nil
}

func (s *Service) output(j Job) (*os.File, error) {
	dir, err := directory(s.root, false, j.Tenant.Hex(), j.ID.Hex())
	if err != nil {
		return nil, err
	}
	return regular(filepath.Join(dir, "movie.mp4"))
}

var next = map[string]string{"plan": "dialogue", "dialogue": "cut"}

// Each claim processes one checkpoint. A lease token fences late MongoDB writes.
// Redis submission is idempotent even if the publisher crashes before saving progress.
func (s *Service) tick(ctx context.Context, now time.Time) error {
	var j Job
	token := primitive.NewObjectID()
	err := s.jobs.FindOneAndUpdate(ctx, bson.M{"dispatchAt": bson.M{"$lte": now}},
		bson.M{"$set": bson.M{"lease": token, "dispatchAt": now.Add(time.Minute)}},
		options.FindOneAndUpdate().SetSort(bson.D{{Key: "dispatchAt", Value: 1}})).Decode(&j)
	if err != nil {
		return err
	}
	set := bson.M{"updated": now, "dispatchAt": now.Add(time.Second)}
	unset := bson.M{"lease": ""}
	update := bson.M{"$set": set, "$unset": unset}
	finish := func(status string) {
		set["status"] = status
		delete(set, "dispatchAt")
		unset["dispatchAt"] = ""
	}
	process := func() error {
		if j.Status == "queued" {
			var inputErr error
			if j.Mode == "storyboard" {
				_, inputErr = s.storyFiles(j)
			} else {
				inputErr = s.stageInputs(j)
			}
			if err := inputErr; err != nil {
				if errors.Is(err, invalid) || os.IsNotExist(err) {
					finish("failed")
					return nil
				}
				return err
			}
		}
		key, err := productionqueue.Submit(ctx, s.client, j.Tenant.Hex(), j.ID.Hex(), j.Clips, j.Stage, j.Mode)
		if err != nil {
			return err
		}
		result, err := s.client.Get(ctx, key).Result()
		if errors.Is(err, redis.Nil) {
			set["status"] = "running"
			return nil
		}
		if err != nil {
			return err
		}
		if result != "done" {
			finish("failed")
			return nil
		}
		if stage := next[j.Stage]; stage != "" {
			set["stage"] = stage
			set["status"] = "running"
			set["dispatchAt"] = now
		} else if j.Mode == "storyboard" {
			b, err := s.readBoard(j)
			if err != nil {
				finish("failed")
				return nil
			}
			set["board"] = b
			set["clips"] = len(b.Shots)
			finish("completed")
		} else {
			f, err := s.output(j)
			if err != nil {
				finish("failed")
				return nil
			}
			f.Close()
			finish("completed")
		}
		update["$push"] = bson.M{"completed": j.Stage}
		return nil
	}
	failure := process()
	if failure != nil {
		set["dispatchAt"] = now.Add(5 * time.Second)
	}
	_, err = s.jobs.UpdateOne(ctx, bson.M{"tenantId": j.Tenant, "_id": j.ID, "lease": token}, update)
	return errors.Join(err, failure)
}

func (s *Service) Run(ctx context.Context) {
	if s.gen != nil {
		done := make(chan struct{})
		go func() { defer close(done); s.generationLoop(ctx) }()
		filmsDone := make(chan struct{})
		go func() { defer close(filmsDone); s.filmLoop(ctx) }()
		defer func() { <-filmsDone }()
		defer func() { <-done }()
	}
	for ctx.Err() == nil {
		err := s.tick(ctx, time.Now().UTC())
		if err == nil {
			continue
		}
		if !errors.Is(err, mongo.ErrNoDocuments) && ctx.Err() == nil {
			slog.Error("production relay retry", "error", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(250 * time.Millisecond):
		}
	}
}
