package models

import (
	"sync"
	"time"
)

// UserType: yardım gönderecek (donor) veya yardım alacak (recipient).
const (
	UserTypeGonderen = "yardim_gonderecek"
	UserTypeAlacak   = "yardim_alacak"
)

// User — TC ile tek hesap; şifre hash'lenir.
type User struct {
	ID        int       `json:"id"`
	TC        string    `json:"tc"`         // 11 haneli, unique
	PasswordHash string `json:"-"`          // API'de gönderilmez
	UserType  string    `json:"user_type"`  // yardim_gonderecek | yardim_alacak
	CreatedAt time.Time `json:"created_at"`
}

// UserStore in-memory kullanıcı deposu.
type UserStore struct {
	mu     sync.RWMutex
	users  []User
	byTC   map[string]*User
	nextID int
}

// NewUserStore yeni store oluşturur.
func NewUserStore() *UserStore {
	return &UserStore{
		users:  nil,
		byTC:   make(map[string]*User),
		nextID: 1,
	}
}

// GetByTC TC ile kullanıcı döner.
func (s *UserStore) GetByTC(tc string) (User, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	u, ok := s.byTC[tc]
	if !ok {
		return User{}, false
	}
	return *u, true
}

// Create yeni kullanıcı ekler. TC unique olmalı.
func (s *UserStore) Create(tc, passwordHash, userType string) (User, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, exists := s.byTC[tc]; exists {
		return User{}, false
	}
	u := User{
		ID:          s.nextID,
		TC:          tc,
		PasswordHash: passwordHash,
		UserType:    userType,
		CreatedAt:   time.Now(),
	}
	s.nextID++
	s.users = append(s.users, u)
	s.byTC[tc] = &s.users[len(s.users)-1]
	return u, true
}

// GetByID ID ile kullanıcı döner.
func (s *UserStore) GetByID(id int) (User, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for i := range s.users {
		if s.users[i].ID == id {
			return s.users[i], true
		}
	}
	return User{}, false
}
