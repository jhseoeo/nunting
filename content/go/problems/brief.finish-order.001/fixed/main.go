package main

import (
	"fmt"
	"sync"
)

func survey(drones []string, fly func(drone string) string) (photos, landed []string) {
	photos = make([]string, len(drones))
	var (
		wg sync.WaitGroup
		mu sync.Mutex
	)
	for i, drone := range drones {
		wg.Go(func() {
			photos[i] = fly(drone)
			mu.Lock()
			defer mu.Unlock()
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
