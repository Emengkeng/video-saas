// Command approve imports trusted, reviewed clips into the private media store.
package main

import (
	"fmt"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"lastsaas/internal/production"
	"log"
	"os"
	"strconv"
)

func main() {
	root := os.Getenv("MEDIA_ROOT")
	if len(os.Args) != 5 || root == "" {
		log.Fatal("set MEDIA_ROOT and run approve TENANT_ID SOURCE_DIR assembly|directed CLIPS")
	}
	tenant, err := primitive.ObjectIDFromHex(os.Args[1])
	if err != nil {
		log.Fatal(err)
	}
	n, err := strconv.Atoi(os.Args[4])
	if err != nil {
		log.Fatal(err)
	}
	revision, err := production.Approve(root, tenant, os.Args[2], os.Args[3], n)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(revision)
}
