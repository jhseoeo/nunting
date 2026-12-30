package main

import "fmt"

type Store struct {
	todos  map[int]string
	nextID int
}

func NewStore() *Store {
	return &Store{todos: map[int]string{}, nextID: 1}
}

func (s *Store) Add(title string) int {
	id := s.nextID
	s.todos[id] = title
	s.nextID++
	return id
}

func (s *Store) Delete(id int) {
	delete(s.todos, id)
}

func main() {
	store := NewStore()
	store.Add("laundry")
	gym := store.Add("gym")
	store.Delete(gym)
	email := store.Add("email")
	fmt.Println(email, len(store.todos))
}
