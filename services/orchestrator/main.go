// Command orchestrator submits a local assembly job. Only trusted operators may use it.
package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"regexp"
	"strconv"
	"time"

	"github.com/redis/go-redis/v9"
)

var id = regexp.MustCompile("^[a-zA-Z0-9_-]{1,64}$")

func validate(tenant, job string, count int) error {
	if !id.MatchString(tenant) || !id.MatchString(job) || count < 1 || count > 75 {
		return fmt.Errorf("expected safe tenant/job IDs and 1–75 clips")
	}
	return nil
}

// A retry with the same ID must refer to the same immutable input directory.
var submit = redis.NewScript(`
local mode=redis.call("GET", KEYS[3])
if mode and mode ~= ARGV[4] then return redis.error_reply("job mode conflict") end
if ARGV[4]=="directed" and redis.call("EXISTS", KEYS[4])==1 then return redis.error_reply("legacy assembly exists") end
local previous = redis.call("GET", KEYS[1])
if previous then
 if previous ~= ARGV[3] then return redis.error_reply("job already exists with different clip count") end
 return 0
end
redis.call("XADD",KEYS[2],"*","tenant",ARGV[1],"job",ARGV[2],"clips",ARGV[3])
redis.call("SET",KEYS[3],ARGV[4])
redis.call("SET",KEYS[1],ARGV[3])
return 1`)

func stage(ctx context.Context, client *redis.Client, tenant, job string, count int, name, mode string) error {
	if err := validate(tenant, job, count); err != nil {
		return err
	}
	base := "video:v1:" + tenant + ":" + job
	key := base
	if name != "assemble" {
		key += ":" + name
	}
	if err := submit.Run(ctx, client, []string{key + ":request", "video:v1:" + name, base + ":mode", base + ":request"}, tenant, job, count, mode).Err(); err != nil {
		return err
	}
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()
	for {
		result, err := client.Get(ctx, key+":result").Result()
		switch {
		case err == nil:
			if result != "done" {
				return fmt.Errorf("%s failed for %s/%s: %s", name, tenant, job, result)
			}

			return nil
		case err != redis.Nil:
			return err
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("stopped waiting, job may still run: %w", ctx.Err())
		case <-ticker.C:
		}
	}
}

func main() {
	mode := "assembly"
	stages := []string{"assemble"}
	if len(os.Args) == 5 && os.Args[4] == "--directed" {
		mode = "directed"
		stages = []string{"plan", "dialogue", "cut"}
	} else if len(os.Args) != 4 {
		log.Fatal("usage: orchestrator TENANT JOB CLIPS [--directed]")
	}
	count, err := strconv.Atoi(os.Args[3])
	if err != nil {
		log.Fatal(err)
	}
	address := os.Getenv("REDIS_ADDR")
	if address == "" {
		address = "127.0.0.1:6379"
	}
	client := redis.NewClient(&redis.Options{Addr: address})
	defer client.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 35*time.Minute)
	defer cancel()
	for _, name := range stages {
		if err := stage(ctx, client, os.Args[1], os.Args[2], count, name, mode); err != nil {
			log.Fatal(err)
		}
	}
	fmt.Printf("%s/%s/movie.mp4\n", os.Args[1], os.Args[2])
}
