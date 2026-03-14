package middleware

import (
	"context"
	"net/http"
	"strings"

	"workshop-backend/internal/models"
)

type contextKey string

const UserIDKey contextKey = "user_id"

// RequireAuth token varsa context'e user_id koyar; yoksa 401 döner.
func RequireAuth(sessions *models.SessionStore) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			auth := r.Header.Get("Authorization")
			if auth == "" {
				http.Error(w, `{"error":"Giriş gerekli"}`, http.StatusUnauthorized)
				w.Header().Set("Content-Type", "application/json")
				return
			}
			const prefix = "Bearer "
			if !strings.HasPrefix(auth, prefix) {
				http.Error(w, `{"error":"Geçersiz token"}`, http.StatusUnauthorized)
				w.Header().Set("Content-Type", "application/json")
				return
			}
			token := strings.TrimSpace(auth[len(prefix):])
			userID, ok := sessions.Get(token)
			if !ok {
				http.Error(w, `{"error":"Oturum süresi dolmuş veya geçersiz"}`, http.StatusUnauthorized)
				w.Header().Set("Content-Type", "application/json")
				return
			}
			ctx := context.WithValue(r.Context(), UserIDKey, userID)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// GetUserID request context'inden user_id döner (middleware kullanıldıysa).
func GetUserID(ctx context.Context) (int, bool) {
	v := ctx.Value(UserIDKey)
	if v == nil {
		return 0, false
	}
	id, ok := v.(int)
	return id, ok
}
