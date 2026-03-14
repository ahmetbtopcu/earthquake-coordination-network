package main

import (
	"log"
	"net/http"

	"workshop-backend/internal/routes"
)

func main() {
	router := routes.NewRouter()
	log.Println("Backend listening on http://localhost:8080")
	if err := http.ListenAndServe(":8080", router); err != nil {
		log.Fatal(err)
	}
}
