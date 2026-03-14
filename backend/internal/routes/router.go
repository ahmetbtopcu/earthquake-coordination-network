package routes

import (
	"net/http"

	"workshop-backend/internal/controllers"
	"workshop-backend/internal/middleware"
	"workshop-backend/internal/models"
)

// NewRouter returns the HTTP handler with all API routes.
func NewRouter() http.Handler {
	mux := http.NewServeMux()

	userStore := models.NewUserStore()
	sessionStore := models.NewSessionStore()
	needStore := models.NewNeedStore()

	authCtrl := controllers.NewAuthController(userStore, sessionStore)
	needsCtrl := controllers.NewNeedsController(needStore, userStore)

	auth := middleware.RequireAuth(sessionStore)

	// Auth (kayıt / giriş)
	mux.HandleFunc("POST /api/auth/register", authCtrl.Register)
	mux.HandleFunc("POST /api/auth/login", authCtrl.Login)
	mux.HandleFunc("GET /api/auth/me", auth(http.HandlerFunc(authCtrl.Me)))

	// İhtiyaçlar: liste herkese açık; ekleme giriş zorunlu (yardım alacak, 1 talep)
	mux.HandleFunc("GET /api/needs", needsCtrl.List)
	mux.Handle("POST /api/needs", auth(http.HandlerFunc(needsCtrl.Create)))
	mux.HandleFunc("PATCH /api/needs/", needsCtrl.UpdateStatus)

	// Health check
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"ok"}`))
	})

	return corsMiddleware(mux)
}

// corsMiddleware allows frontend (localhost:3000) to call the API.
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
