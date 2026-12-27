package main

import (
	"fmt"
	"sync"
)

func survey(drones []string, fly func(drone string) string) (photos, landed []string) {
	var (
		wg sync.WaitGroup
		mu sync.Mutex
	)
	for _, drone := range drones {
		wg.Go(func() {
			photo := fly(drone)
			mu.Lock()
			defer mu.Unlock()
			photos = append(photos, photo)
			landed = append(landed, drone)
		})
	}
	wg.Wait()
	return photos, landed
}

func main() {
	photos, landed := survey([]string{"red", "blue"}, func(drone string) string { return drone + ".jpg" })
	fmt.Println(len(photos), "photos,", len(landed), "drones back")
}
