# Beat Racer (G0362)

A rhythm-based 2D arcade racing game built with HTML5 Canvas, CSS3, vanilla JavaScript, and the Web Audio API.
🎯 About the Game

BEAT RACER (G0362) is a 2D rhythm-based racing game where players must synchronize their acceleration and drifting with the beat. The game focuses on timing, precision, and quick decision-making.

🏁 Game Objective

Follow the rhythm, accelerate at the right moments, drift smoothly, overcome challenges, and complete both levels while achieving a high score.

🎮 Levels

- Level 1 – Beginner Stage: Learn the basic acceleration and drifting mechanics through a guided racing experience.
- Level 2 – Advanced Stage: Face additional environmental challenges, switches, and limited resources.

🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript
- HTML5 Canvas


🚀 Future Improvements

- More challenging racing levels.
- Improved visual and sound effects.
- Additional cars and environments.
- Enhanced gameplay experience.

👩‍💻 Author

Developed as a 2D game development project.

🌐 Live Demo

"Play BEAT RACER" (https://samisomu07-prog.github.io/beat-racer/)


BEAT RACER – Feel the Beat. Master the Race! 🏎️
## Features
- **Main Menu & HUD:** Neon arcade UI with live Score, Multiplier, Best Score (`localStorage`), Timer, Speedometer (`KM/H`), Energy Bar (Level 2+), Beat Indicator, Combo Counter, Drift Counter, and Level progression.
- **Rhythm System:** Beat-synced synthwave kick & bassline (`120 BPM` → `132 BPM` → `144 BPM`). Timing acceleration, steering, and drifting to the beat earns bonus points, combo multipliers (`1x`–`4x`), and speed boosts.
- **Drifting & Overdrive:** Smooth drift physics with neon skid marks, smoke, and sparks. Hit golden environmental **Beat Switches** in Level 2+ to activate **Overdrive** (halved energy drain + bonus points).
- **Obstacles & Collisions:** Road barriers, hazard cone clusters, moving sweeper drones, guardrail bounces, and environmental edge grazes with screen shake and impact audio.
- **Complete Game States:** Main Menu, Playing, Paused (`Esc` / `P`), Level 1 Victory (unlocks Level 2), Game Over (5 collisions), and Win State (Finish Line results).
- **Desktop & Mobile Support:** Keyboard (`Arrow` / `WASD`, `Space` / `Shift` to drift) and responsive on-screen touch controls.

## Controls
| Action | Keyboard | Mobile Touch |
| --- | --- | --- |
| Steer Left / Right | `←` / `→` or `A` / `D` | `◀` / `▶` |
| Accelerate | `↑` or `W` | `▲` |
| Brake | `↓` or `S` | `▼` |
| Drift | `Space` or `Shift` | `DRIFT` |
| Pause / Resume | `Esc` or `P` | — |

## Project Structure
```
beat racer/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── images/
    └── sounds/
```

## Deploy to GitHub Pages
1. Push this folder to a GitHub repository (make sure `index.html` is at the repository root).
2. Open the repository **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose `main` and `/ (root)`, then click **Save**.
5. GitHub will publish the live game URL within a minute or two.
🎮 Play the Game

Experience Beat Racer here:

"Play BEAT RACER" (https://samisomu07-prog.github.io/beat-racer/)
