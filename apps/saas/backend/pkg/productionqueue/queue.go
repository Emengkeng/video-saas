// Package productionqueue shares the v1 wire protocol between LastSaaS and the local CLI.
package productionqueue

import (
	"context"
	"github.com/redis/go-redis/v9"
)

// A retry with the same ID must refer to the same immutable input directory.
var submit = redis.NewScript(`
local mode=redis.call("GET", KEYS[3])
if mode and mode ~= ARGV[4] then return redis.error_reply("job mode conflict") end
if ARGV[4]=="directed" and redis.call("EXISTS", KEYS[4])==1 then return redis.error_reply("legacy assembly exists") end
local previous = redis.call("GET", KEYS[1])
if previous then
 if previous ~= ARGV[3] then return redis.error_reply("job already exists with different clip count") end
 if redis.call("EXISTS",KEYS[5])==1 then return 0 end
 local entry=redis.call("GET",KEYS[6])
 if entry and #redis.call("XRANGE",KEYS[2],entry,entry)>0 then return 0 end
 if not entry and redis.call("EXISTS",KEYS[2])==1 then return 0 end
end
local entry=redis.call("XADD",KEYS[2],"*","tenant",ARGV[1],"job",ARGV[2],"clips",ARGV[3])
redis.call("SET",KEYS[6],entry)
redis.call("SET",KEYS[3],ARGV[4])
redis.call("SET",KEYS[1],ARGV[3])
return 1`)

// Submit is safe to repeat after an uncertain Redis write. It returns the result key.
func Submit(ctx context.Context, client *redis.Client, tenant, job string, count int, name, mode string) (string, error) {
	base := "video:v1:" + tenant + ":" + job
	key := base
	if name != "assemble" {
		key += ":" + name
	}
	if err := submit.Run(ctx, client, []string{key + ":request", "video:v1:" + name, base + ":mode", base + ":request", key + ":result", key + ":entry"}, tenant, job, count, mode).Err(); err != nil {
		return "", err
	}
	return key + ":result", nil
}
