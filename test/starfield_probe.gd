extends SceneTree
## Prints the values of the game's starfield hash, for the website's golden
## vectors (test/motion.test.mjs, GOLDEN). hash01 and _mix are copied verbatim
## from the game repo's lunar-lander/scripts/pages/starfield.gd - if that file
## changes, re-run this and update GOLDEN. It needs no project; run it with a
## private APPDATA so the player's real profile stays untouched:
##   Godot_v4.7.2-stable_win64_console.exe --headless --script test/starfield_probe.gd

static func _mix(h: int) -> int:
	h ^= h >> 30
	h *= -0x40A7B892E31B1A46
	h ^= h >> 27
	h *= -0x6B2FB644ECCEEE14
	return h ^ (h >> 31)

static func hash01(s: int, a: int, b: int) -> float:
	var h := _mix(s ^ (a * -0x61C8864680B583EB))
	h = _mix(h ^ (b * -0x3D4D51C2D82B14B0))
	return float(h & 0x7FFFFFFF) * (1.0 / 2147483648.0)

func _init() -> void:
	for i in 12:
		print("y%d %.10f" % [i, hash01(0, 2207, i)])
	for k in 12:
		print("f%d %.10f" % [k, hash01(0, 77, k)])
	quit()
