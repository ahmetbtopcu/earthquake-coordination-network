package models

import (
	"sync"
	"time"
)

// Need represents an need card (stories.md). UserID: talebi oluşturan (yardım alacak).
type Need struct {
	ID          int       `json:"id"`
	UserID      int       `json:"user_id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Category    string    `json:"category"`
	Status      string    `json:"status"` // "open" | "fulfilled"
	CreatedAt   time.Time `json:"created_at"`
}

// NeedStore holds needs in memory. Replace with PostgreSQL for production.
type NeedStore struct {
	mu    sync.RWMutex
	items []Need
	nextID int
}

// NewNeedStore creates an in-memory store. Workshop'da DB bağlanınca bu kaldırılır.
func NewNeedStore() *NeedStore {
	return &NeedStore{nextID: 1}
}

func (s *NeedStore) List() []Need {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]Need, len(s.items))
	copy(out, s.items)
	return out
}

// CountOpenByUser bu kullanıcının açık (open) ihtiyaç sayısı.
func (s *NeedStore) CountOpenByUser(userID int) int {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var n int
	for i := range s.items {
		if s.items[i].UserID == userID && s.items[i].Status == "open" {
			n++
		}
	}
	return n
}

func (s *NeedStore) Create(userID int, title, description, category string) Need {
	s.mu.Lock()
	defer s.mu.Unlock()
	n := Need{
		ID:          s.nextID,
		UserID:      userID,
		Title:       title,
		Description: description,
		Category:    category,
		Status:      "open",
		CreatedAt:   time.Now(),
	}
	s.nextID++
	s.items = append(s.items, n)
	return n
}

func (s *NeedStore) SetStatus(id int, status string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i := range s.items {
		if s.items[i].ID == id {
			s.items[i].Status = status
			return true
		}
	}
	return false
}
