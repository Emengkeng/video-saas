// Command orchestrator submits a local assembly job. Only trusted operators may use it.
package main

import (
	"context"
	"fmt"
	"lastsaas/pkg/productionqueue"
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

func stage(ctx context.Context, client *redis.Client, tenant, job string, count int, name, mode string) error {
	if err := validate(tenant, job, count); err != nil {
		return err
	}
	key, err := productionqueue.Submit(ctx, client, tenant, job, count, name, mode)
	if err != nil {
		return err
	}
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()
	for {
		result, err := client.Get(ctx, key).Result()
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
