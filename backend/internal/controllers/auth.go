package controllers

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"strings"

	"golang.org/x/crypto/bcrypt"
	"workshop-backend/internal/middleware"
	"workshop-backend/internal/models"
)

// AuthController TC + şifre ile kayıt ve giriş.
type AuthController struct {
	users   *models.UserStore
	sessions *models.SessionStore
}

// NewAuthController yeni auth controller.
func NewAuthController(users *models.UserStore, sessions *models.SessionStore) *AuthController {
	return &AuthController{users: users, sessions: sessions}
}

// RegisterRequest kayıt isteği.
type RegisterRequest struct {
	TC       string `json:"tc"`
	Password string `json:"password"`
	UserType string `json:"user_type"` // yardim_gonderecek | yardim_alacak
}

// LoginRequest giriş isteği.
type LoginRequest struct {
	TC       string `json:"tc"`
	Password string `json:"password"`
}

// AuthResponse token + kullanıcı bilgisi (şifre yok).
type AuthResponse struct {
	Token   string       `json:"token"`
	User    UserResponse `json:"user"`
}

// UserResponse API'de dönen kullanıcı (şifre yok).
type UserResponse struct {
	ID        int    `json:"id"`
	TC        string `json:"tc"`
	UserType  string `json:"user_type"`
}

// Register POST /api/auth/register — TC + şifre ile kayıt.
func (c *AuthController) Register(w http.ResponseWriter, r *http.Request) {
	var req RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Geçersiz istek"})
		return
	}
	req.TC = strings.TrimSpace(req.TC)
	if len(req.TC) != 11 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "TC Kimlik No 11 haneli olmalıdır"})
		return
	}
	if len(req.Password) < 6 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Şifre en az 6 karakter olmalıdır"})
		return
	}
	if req.UserType != models.UserTypeGonderen && req.UserType != models.UserTypeAlacak {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "user_type: yardim_gonderecek veya yardim_alacak olmalıdır"})
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Şifre işlenemedi"})
		return
	}
	u, ok := c.users.Create(req.TC, string(hash), req.UserType)
	if !ok {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "Bu TC Kimlik No ile zaten kayıt yapılmış"})
		return
	}
	token := generateToken()
	c.sessions.Set(token, u.ID)
	writeJSON(w, http.StatusCreated, AuthResponse{
		Token: token,
		User:  UserResponse{ID: u.ID, TC: u.TC, UserType: u.UserType},
	})
}

// Login POST /api/auth/login — TC + şifre ile giriş.
func (c *AuthController) Login(w http.ResponseWriter, r *http.Request) {
	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Geçersiz istek"})
		return
	}
	req.TC = strings.TrimSpace(req.TC)
	u, ok := c.users.GetByTC(req.TC)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "TC veya şifre hatalı"})
		return
	}
	if err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(req.Password)); err != nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "TC veya şifre hatalı"})
		return
	}
	token := generateToken()
	c.sessions.Set(token, u.ID)
	writeJSON(w, http.StatusOK, AuthResponse{
		Token: token,
		User:  UserResponse{ID: u.ID, TC: u.TC, UserType: u.UserType},
	})
}

// Me GET /api/auth/me — Token ile giriş yapmış kullanıcı bilgisi.
func (c *AuthController) Me(w http.ResponseWriter, r *http.Request) {
	id, ok := middleware.GetUserID(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Giriş yapılmamış"})
		return
	}
	u, ok := c.users.GetByID(id)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Kullanıcı bulunamadı"})
		return
	}
	writeJSON(w, http.StatusOK, UserResponse{ID: u.ID, TC: u.TC, UserType: u.UserType})
}

func generateToken() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}
