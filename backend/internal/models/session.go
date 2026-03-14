package models

import (
	"sync"
	"time"
)

// Session — token ile kullanıcı eşleştirme (basit auth).
type Session struct {
	Token     string
	UserID    int
	ExpiresAt time.Time
}

// SessionStore token -> Session.
type SessionStore struct {
	mu       sync.RWMutex
	sessions map[string]Session
}

// NewSessionStore yeni session store.
func NewSessionStore() *SessionStore {
	return &SessionStore{sessions: make(map[string]Session)}
}

// Set token ile kullanıcı kaydeder (örn. 7 gün geçerli).
func (s *SessionStore) Set(token string, userID int) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.sessions[token] = Session{
		Token:     token,
		UserID:    userID,
		ExpiresAt: time.Now().Add(7 * 24 * time.Hour),
	}
}

// Get token ile userID döner; süresi dolmuşsa false.
func (s *SessionStore) Get(token string) (userID int, ok bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	ses, ok := s.sessions[token]
	if !ok || time.Now().After(ses.ExpiresAt) {
		return 0, false
	}
	return ses.UserID, true
}
