package main

import (
	"errors"
	"fmt"
)

type User struct {
	Name string
	Age  int
}

func NewUser(name string, age int) (*User, error) {
	if name == "" {
		return nil, errors.New("name is empty")
	}
	if age < 14 {
		return nil, errors.New("must be 14 or older")
	}
	return &User{Name: name, Age: age}, nil
}

func main() {
	mina, err := NewUser("mina", 20)
	fmt.Println(mina, err)
	joon, err := NewUser("joon", 12)
	fmt.Println(joon, err)
}
