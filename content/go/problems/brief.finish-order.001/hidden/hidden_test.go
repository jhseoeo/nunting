package main

import (
	"slices"
	"testing"
	"testing/synctest"
)

func TestPhotosFromTheTopAndDronesAsTheyLand(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		drones := []string{"red", "blue", "green", "white"}
		gates := map[string]chan bool{}
		for _, drone := range drones {
			gates[drone] = make(chan bool)
		}
		flying := make(chan string, len(drones))
		var photos, landed []string
		go func() {
			photos, landed = survey(drones, func(drone string) string {
				flying <- drone
				<-gates[drone]
				return drone + ".jpg"
			})
		}()
		synctest.Wait()
		if len(flying) != len(drones) {
			t.Errorf("%d drones fly together, want %d", len(flying), len(drones))
		}
		back := []string{"green", "red", "white", "blue"}
		for _, drone := range back {
			close(gates[drone])
			synctest.Wait()
		}
		if want := []string{"red.jpg", "blue.jpg", "green.jpg", "white.jpg"}; !slices.Equal(photos, want) {
			t.Errorf("photos = %v, want %v", photos, want)
		}
		if !slices.Equal(landed, back) {
			t.Errorf("landed = %v, want %v", landed, back)
		}
	})
}
