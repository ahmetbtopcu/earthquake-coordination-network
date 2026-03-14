package controllers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"workshop-backend/internal/middleware"
	"workshop-backend/internal/models"
)

// NeedsController handles /api/needs endpoints (stories.md).
type NeedsController struct {
	store     *models.NeedStore
	userStore *models.UserStore
}

// NewNeedsController creates a new NeedsController.
func NewNeedsController(store *models.NeedStore, userStore *models.UserStore) *NeedsController {
	return &NeedsController{store: store, userStore: userStore}
}

// List returns all needs (GET /api/needs).
func (c *NeedsController) List(w http.ResponseWriter, r *http.Request) {
	needs := c.store.List()
	writeJSON(w, http.StatusOK, needs)
}

// Create adds a new need (POST /api/needs). Giriş zorunlu; sadece yardim_alacak 1 açık talep açabilir.
func (c *NeedsController) Create(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Giriş gerekli"})
		return
	}
	u, ok := c.userStore.GetByID(userID)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Kullanıcı bulunamadı"})
		return
	}
	if u.UserType != models.UserTypeAlacak {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "Sadece yardım alacak hesabı ile talep oluşturabilirsiniz"})
		return
	}
	if c.store.CountOpenByUser(userID) >= 1 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Zaten bir açık yardım talebiniz var. Bir kişi aynı anda yalnızca bir talep açabilir."})
		return
	}
	var input struct {
		Title       string `json:"title"`
		Description string `json:"description"`
		Category    string `json:"category"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Geçersiz istek"})
		return
	}
	if strings.TrimSpace(input.Title) == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Başlık zorunludur"})
		return
	}
	cat := input.Category
	if cat == "" {
		cat = "Diğer"
	}
	n := c.store.Create(userID, input.Title, input.Description, cat)
	writeJSON(w, http.StatusCreated, n)
}

// UpdateStatus sets status to fulfilled (PATCH /api/needs/:id).
func (c *NeedsController) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimPrefix(r.URL.Path, "/api/needs/")
	id, err := strconv.Atoi(strings.TrimSuffix(path, "/"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid id"})
		return
	}
	var input struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return
	}
	if input.Status != "fulfilled" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "status must be fulfilled"})
		return
	}
	ok := c.store.SetStatus(id, "fulfilled")
	if !ok {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "need not found"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "fulfilled"})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
