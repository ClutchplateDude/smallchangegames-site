extends SceneTree
## Prints the game's own values for the website's scene pins (test/page.test.mjs and
## test/motion.test.mjs): the main menu's terrain, pad and attract loop, and the Booster's
## line art and plume - read from the game's functions and constants, nothing copied. If
## menu_scene.gd, lander.gd or replay_playback.gd changes, re-run this and update the golden
## values in those tests.
## It runs inside the game project (so res:// resolves), headless, with a private APPDATA so
## the player's real profile stays untouched:
##   APPDATA=<an empty scratch folder> Godot_v4.7.2-stable_win64_console.exe --headless ^
##     --path <game-01>/lunar-lander --script <this repo>/test/menu_scene_probe.gd
## Line kinds: const, color, ground, ridge, pad, rest, start, pose, poly, plume, glow.

const BOOSTER_SET := ["BOOSTER_BODY", "BOOSTER_BAND", "BOOSTER_BAND2", "BOOSTER_SKIRT", "BOOSTER_OCTA",
	"BOOSTER_FIN_L", "BOOSTER_FIN_R", "BOOSTER_LEG_L", "BOOSTER_STRUT_L", "BOOSTER_LEG_R",
	"BOOSTER_STRUT_R", "NOZZLE", "PAD_L", "PAD_R"]

func _initialize() -> void: # not _init: the project's autoloads (Prefs, Tuning) exist only once the loop starts
	var menu := load("res://scripts/pages/menu_scene.gd")
	var lander := load("res://scripts/sim/lander.gd")
	var menu_consts: Dictionary = menu.get_script_constant_map()
	var lander_consts: Dictionary = lander.get_script_constant_map()
	for name in ["GROUND_Y", "PAD_X0", "PAD_X1", "PAD_MULT", "CRAFT_SCALE", "ARRIVE", "LEAN_MAX",
			"CRUISE_THR", "TOUCH_THR", "DESCENT", "FADE_IN", "REST", "FADE_OUT", "LOOP"]:
		print("const menu.%s %s" % [name, menu_consts[name]])
	for name in ["FOOT_Y", "BOOSTER_PIVOT_Y", "PPM", "LINE_W", "PLUME_EDGE_W", "PLUME_PULSE_HZ", "PLUME_PULSE_DIM"]:
		print("const lander.%s %s" % [name, lander_consts[name]])
	for name in ["COLOR_GROUND", "COLOR_RIDGE", "COLOR_RIDGE_FILL", "COLOR_FILL", "COLOR_PAD"]:
		print("color menu.%s %s" % [name, menu_consts[name]])
	for name in ["COLOR", "COLOR_PLUME", "COLOR_PLUME_EDGE"]:
		print("color lander.%s %s" % [name, lander_consts[name]])
	print("color lander.BOOSTER %s" % lander.SKINS["booster"]["color"])
	for x in range(0, 1289, 8):
		print("ground %d %.6f" % [x, menu.ground_y(x)])
	for x in range(0, 1289, 8):
		print("ridge %d %.6f" % [x, menu.ridge_y(x)])
	var pc: Vector2 = menu.pad_center()
	print("pad %.6f %.6f" % [pc.x, pc.y])
	print("rest %.6f" % menu.rest_y("booster"))
	print("start %.6f %.6f" % [menu.START.x, menu.START.y])
	for at in [0.0, 0.4, 0.8, 1.3, 2.3, 4.0, 5.3, 7.1, 9.8, 11.0, 12.4, 13.0]:
		var s: Dictionary = menu.attract_state(at, "booster")
		var pos: Vector2 = s["pos"]
		print("pose %.1f %.6f %.6f %.6f %.6f %.6f" % [at, pos.x, pos.y, s["angle"], s["throttle"], s["alpha"]])
	var craft: Node2D = lander.new()
	craft.set_skin("booster")
	var dy: float = lander.booster_ink_dy()
	var by_name := {
		"BOOSTER_BODY": lander.BOOSTER_BODY, "BOOSTER_BAND": lander.BOOSTER_BAND,
		"BOOSTER_BAND2": lander.BOOSTER_BAND2, "BOOSTER_SKIRT": lander.BOOSTER_SKIRT,
		"BOOSTER_OCTA": lander.BOOSTER_OCTA, "BOOSTER_FIN_L": lander.BOOSTER_FIN_L,
		"BOOSTER_FIN_R": lander.BOOSTER_FIN_R, "BOOSTER_LEG_L": lander.BOOSTER_LEG_L,
		"BOOSTER_STRUT_L": lander.BOOSTER_STRUT_L, "BOOSTER_LEG_R": lander.BOOSTER_LEG_R,
		"BOOSTER_STRUT_R": lander.BOOSTER_STRUT_R, "NOZZLE": lander.NOZZLE,
		"PAD_L": lander.PAD_L, "PAD_R": lander.PAD_R,
	}
	for poly in craft.art_polylines():
		for name in BOOSTER_SET:
			if lander.ink_shift(by_name[name], dy) == poly:
				print("poly %s %s" % [name, _pts(poly)])
				break
	for t in [0, 1, 3, 7, 20, 59, 60, 100, 1000]:
		craft.throttle = 0.45
		craft._tick = t
		craft.fuel = 1.0
		var p: Dictionary = craft.plume_draw()
		print("plume %d %s %s %s %s" % [t, _pts(p["tri"]), p["fill"], p["edge"], p["edge_w"]])
		print("glow %d %.6f" % [t, lander.plume_glow(t)])
	craft.free()
	quit()

func _pts(pts: PackedVector2Array) -> String:
	var out := PackedStringArray()
	for p in pts:
		out.append("%.6f,%.6f" % [p.x, p.y])
	return ";".join(out)
