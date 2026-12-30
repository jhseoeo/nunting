package main

import "fmt"

type File struct {
	Name string
}

func open(name string) *File {
	fmt.Println("open", name)
	return &File{Name: name}
}

func (f *File) Close() {
	fmt.Println("close", f.Name)
}

func show(name string) {
	f := open(name)
	defer f.Close()
	if name == "empty.log" {
		fmt.Println("nothing to read")
		return
	}
	fmt.Println("read", f.Name)
}

func main() {
	show("app.log")
	show("empty.log")
}
