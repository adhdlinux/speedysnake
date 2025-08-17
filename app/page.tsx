"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

interface LeaderboardEntry {
  score: number
  time: number
  date: string
  name: string
}

export default function SnakeGame() {
  const [snakePosition, setSnakePosition] = useState({ x: 0, y: 0 })
  const [applePosition, setApplePosition] = useState({ x: 0, y: 0 })
  const [direction, setDirection] = useState<"up" | "down" | "left" | "right">("right")
  const [score, setScore] = useState(0)
  const [gameStartTime, setGameStartTime] = useState<number>(0)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [isGameRunning, setIsGameRunning] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [speedMultiplier, setSpeedMultiplier] = useState(1)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [playerName, setPlayerName] = useState("")
  const [showNameInput, setShowNameInput] = useState(false)

  const gameLoopRef = useRef<number>()
  const lastFrameTimeRef = useRef<number>(0)

  const GRID_SIZE = 20
  const GAME_WIDTH = 400
  const GAME_HEIGHT = 400

  const randomPosition = useCallback(() => {
    return Math.floor(Math.random() * (GAME_WIDTH / GRID_SIZE)) * GRID_SIZE
  }, [])

  const placeApple = useCallback(() => {
    setApplePosition({
      x: randomPosition(),
      y: randomPosition(),
    })
  }, [randomPosition])

  const loadLeaderboard = useCallback(() => {
    const saved = localStorage.getItem("snake-leaderboard")
    if (saved) {
      setLeaderboard(JSON.parse(saved))
    }
  }, [])

  const saveToLeaderboard = useCallback(
    (finalScore: number, finalTime: number, name: string) => {
      const newEntry: LeaderboardEntry = {
        score: finalScore,
        time: finalTime,
        date: new Date().toLocaleDateString(),
        name: name || "Anonymous",
      }

      const updated = [...leaderboard, newEntry].sort((a, b) => b.score - a.score || a.time - b.time).slice(0, 10) // Keep top 10

      setLeaderboard(updated)
      localStorage.setItem("snake-leaderboard", JSON.stringify(updated))
    },
    [leaderboard],
  )

  const resetGame = useCallback(() => {
    setSnakePosition({ x: 0, y: 0 })
    setDirection("right")
    setScore(0)
    setElapsedTime(0)
    setSpeedMultiplier(1)
    setGameOver(false)
    setIsGameRunning(false)
    setShowNameInput(false)
    placeApple()
    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current)
    }
  }, [placeApple])

  const startGame = useCallback(() => {
    setGameStartTime(Date.now())
    setIsGameRunning(true)
    setGameOver(false)
  }, [])

  const handleNameSubmit = useCallback(() => {
    saveToLeaderboard(score, elapsedTime, playerName)
    setShowNameInput(false)
    setPlayerName("")
  }, [saveToLeaderboard, score, elapsedTime, playerName])

  const gameLoop = useCallback(
    (timestamp: number) => {
      if (!isGameRunning || gameOver) return

      if (!lastFrameTimeRef.current) lastFrameTimeRef.current = timestamp
      const deltaTime = timestamp - lastFrameTimeRef.current
      const gameSpeed = 150 / speedMultiplier

      if (deltaTime >= gameSpeed) {
        lastFrameTimeRef.current = timestamp

        setSnakePosition((prevPos) => {
          let newX = prevPos.x
          let newY = prevPos.y

          switch (direction) {
            case "up":
              newY -= GRID_SIZE
              break
            case "down":
              newY += GRID_SIZE
              break
            case "left":
              newX -= GRID_SIZE
              break
            case "right":
              newX += GRID_SIZE
              break
          }

          // Check boundary collision
          if (newX < 0 || newX >= GAME_WIDTH || newY < 0 || newY >= GAME_HEIGHT) {
            setGameOver(true)
            setIsGameRunning(false)
            setShowNameInput(true)
            return prevPos
          }

          // Check apple collision
          if (newX === applePosition.x && newY === applePosition.y) {
            setScore((prev) => prev + 1)
            setSpeedMultiplier((prev) => prev * 1.1)
            placeApple()
          }

          return { x: newX, y: newY }
        })

        // Update timer
        const currentTime = Date.now()
        setElapsedTime(currentTime - gameStartTime)
      }

      gameLoopRef.current = requestAnimationFrame(gameLoop)
    },
    [isGameRunning, gameOver, direction, speedMultiplier, applePosition, score, elapsedTime, gameStartTime, placeApple],
  )

  useEffect(() => {
    if (isGameRunning && !gameOver) {
      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [gameLoop, isGameRunning, gameOver])

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        if (gameOver && !showNameInput) {
          resetGame()
          return
        }
        if (showNameInput) {
          handleNameSubmit()
          return
        }
        if (!isGameRunning && !gameOver) {
          startGame()
          return
        }
      }

      if (!isGameRunning) return

      switch (e.key) {
        case "ArrowUp":
          if (direction !== "down") setDirection("up")
          break
        case "ArrowDown":
          if (direction !== "up") setDirection("down")
          break
        case "ArrowLeft":
          if (direction !== "right") setDirection("left")
          break
        case "ArrowRight":
          if (direction !== "left") setDirection("right")
          break
      }
    }

    window.addEventListener("keydown", handleKeyPress)
    return () => window.removeEventListener("keydown", handleKeyPress)
  }, [direction, isGameRunning, gameOver, showNameInput, resetGame, startGame, handleNameSubmit])

  useEffect(() => {
    loadLeaderboard()
    placeApple()
  }, [loadLeaderboard, placeApple])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="flex gap-8 max-w-6xl w-full">
        {/* Game Area */}
        <Card className="bg-black/80 border-2 border-green-400 shadow-2xl shadow-green-400/20">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl font-bold text-green-400 font-mono tracking-wider">
              🐍 SPEEDY SNAKE
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Game Stats */}
            <div className="flex justify-between text-green-400 font-mono text-sm">
              <div>
                Score: <span className="text-yellow-400 font-bold">{score}</span>
              </div>
              <div>
                Time: <span className="text-cyan-400">{Math.floor(elapsedTime / 1000)}s</span>
              </div>
              <div>
                Speed: <span className="text-red-400">{speedMultiplier.toFixed(1)}x</span>
              </div>
            </div>

            {/* Game Container */}
            <div
              className="relative bg-black border-2 border-green-400 shadow-inner"
              style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
            >
              {/* Grid Pattern */}
              <div
                className="absolute inset-0 opacity-10"
                style={{
                  backgroundImage: `
                    linear-gradient(to right, #00ff00 1px, transparent 1px),
                    linear-gradient(to bottom, #00ff00 1px, transparent 1px)
                  `,
                  backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
                }}
              />

              {/* Snake */}
              <div
                className="absolute bg-gradient-to-br from-green-400 to-green-600 border border-green-300 shadow-lg shadow-green-400/50 transition-all duration-75"
                style={{
                  left: snakePosition.x,
                  top: snakePosition.y,
                  width: GRID_SIZE,
                  height: GRID_SIZE,
                  borderRadius: "2px",
                }}
              >
                {/* Snake Eyes */}
                <div className="absolute top-1 left-1 w-1 h-1 bg-black rounded-full"></div>
                <div className="absolute top-1 right-1 w-1 h-1 bg-black rounded-full"></div>
              </div>

              {/* Apple */}
              <div
                className="absolute bg-gradient-to-br from-red-500 to-red-700 border border-red-400 shadow-lg shadow-red-500/50 transition-all duration-300"
                style={{
                  left: applePosition.x,
                  top: applePosition.y,
                  width: GRID_SIZE,
                  height: GRID_SIZE,
                  borderRadius: "50%",
                }}
              >
                {/* Apple Stem */}
                <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-1 h-2 bg-green-600 rounded-t"></div>
                {/* Apple Highlight */}
                <div className="absolute top-1 left-1 w-2 h-2 bg-red-300 rounded-full opacity-60"></div>
              </div>

              {/* Game Over Overlay */}
              {gameOver && (
                <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
                  <div className="text-center space-y-4">
                    <div className="text-red-400 text-2xl font-bold font-mono">GAME OVER</div>
                    <div className="text-green-400 font-mono">Final Score: {score}</div>
                    <div className="text-cyan-400 font-mono">Time: {Math.floor(elapsedTime / 1000)}s</div>

                    {showNameInput ? (
                      <div className="space-y-3">
                        <div className="text-yellow-400 font-mono text-sm">Enter your name:</div>
                        <Input
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          placeholder="Your name"
                          className="bg-black/50 border-green-400 text-green-400 placeholder-green-400/50 text-center"
                          maxLength={20}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleNameSubmit()
                            }
                          }}
                        />
                        <div className="flex gap-2 justify-center">
                          <Button
                            onClick={handleNameSubmit}
                            className="bg-green-600 hover:bg-green-700 text-black font-bold"
                          >
                            Save Score
                          </Button>
                          <Button
                            onClick={() => {
                              setShowNameInput(false)
                              saveToLeaderboard(score, elapsedTime, "")
                            }}
                            variant="outline"
                            className="border-green-400 text-green-400 hover:bg-green-400 hover:text-black"
                          >
                            Skip
                          </Button>
                        </div>
                        <div className="text-green-400/70 text-xs font-mono">Press Enter to save</div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Button onClick={resetGame} className="bg-green-600 hover:bg-green-700 text-black font-bold">
                          Play Again
                        </Button>
                        <div className="text-green-400/70 text-xs font-mono">Press Enter to restart</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-4">
              {!isGameRunning && !gameOver && (
                <Button onClick={startGame} className="bg-green-600 hover:bg-green-700 text-black font-bold px-8">
                  Start Game
                </Button>
              )}
              <Button
                onClick={() => setShowLeaderboard(!showLeaderboard)}
                variant="outline"
                className="border-green-400 text-green-400 hover:bg-green-400 hover:text-black"
              >
                {showLeaderboard ? "Hide" : "Show"} Leaderboard
              </Button>
            </div>

            {/* Instructions */}
            <div className="text-center text-green-400/70 text-xs font-mono">
              Use arrow keys to control • Press Enter to start/restart
            </div>
          </CardContent>
        </Card>

        {/* Leaderboard */}
        {showLeaderboard && (
          <Card className="bg-black/80 border-2 border-purple-400 shadow-2xl shadow-purple-400/20 min-w-80">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-purple-400 font-mono text-center">🏆 LEADERBOARD</CardTitle>
            </CardHeader>
            <CardContent>
              {leaderboard.length === 0 ? (
                <div className="text-center text-purple-400/70 font-mono">No scores yet!</div>
              ) : (
                <div className="space-y-2">
                  {leaderboard.map((entry, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-purple-900/20 rounded border border-purple-400/30"
                    >
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`
                            ${
                              index === 0
                                ? "border-yellow-400 text-yellow-400"
                                : index === 1
                                  ? "border-gray-300 text-gray-300"
                                  : index === 2
                                    ? "border-orange-400 text-orange-400"
                                    : "border-purple-400 text-purple-400"
                            }
                          `}
                        >
                          #{index + 1}
                        </Badge>
                        <div className="font-mono text-sm">
                          <div className="text-white font-bold">{entry.name}</div>
                          <div className="text-green-400">Score: {entry.score}</div>
                          <div className="text-cyan-400 text-xs">{Math.floor(entry.time / 1000)}s</div>
                        </div>
                      </div>
                      <div className="text-purple-400/70 text-xs font-mono">{entry.date}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
