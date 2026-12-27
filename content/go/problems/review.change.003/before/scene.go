package main

// Scene is one scene to shoot today.
type Scene struct {
	Name  string
	Place string
}

func (s Scene) line() string {
	return s.Name + " at " + s.Place
}
