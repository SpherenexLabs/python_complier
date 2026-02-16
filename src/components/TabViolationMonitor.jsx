import React, { useState, useEffect, useRef } from 'react'

const TabViolationMonitor = ({ onViolation }) => {
  const [violations, setViolations] = useState([])
  const [isMonitoring, setIsMonitoring] = useState(true)
  const [showWarning, setShowWarning] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const audioContextRef = useRef(null)
  const warningTimeoutRef = useRef(null)

  // Initialize audio context for beep sound
  useEffect(() => {
    try {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)()
    } catch (error) {
      console.warn('Audio context not supported:', error)
    }
  }, [])

  // Play beep sound
  const playBeep = () => {
    if (!audioContextRef.current) return

    try {
      const oscillator = audioContextRef.current.createOscillator()
      const gainNode = audioContextRef.current.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContextRef.current.destination)

      oscillator.frequency.setValueAtTime(800, audioContextRef.current.currentTime)
      gainNode.gain.setValueAtTime(0.3, audioContextRef.current.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.5)

      oscillator.start(audioContextRef.current.currentTime)
      oscillator.stop(audioContextRef.current.currentTime + 0.5)
    } catch (error) {
      console.warn('Could not play beep:', error)
    }
  }

  // Show violation warning
  const showViolationWarning = (type, message) => {
    const violation = {
      id: Date.now(),
      type,
      message,
      timestamp: new Date().toLocaleTimeString(),
      date: new Date().toLocaleDateString()
    }

    setViolations(prev => [violation, ...prev.slice(0, 9)]) // Keep last 10 violations
    setShowWarning(true)
    playBeep()

    if (onViolation) {
      onViolation(violation)
    }

    // Clear warning after 3 seconds
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current)
    }
    warningTimeoutRef.current = setTimeout(() => {
      setShowWarning(false)
    }, 3000)
  }

  // Handle visibility change (tab switch)
  useEffect(() => {
    if (!isMonitoring) return

    const handleVisibilityChange = () => {
      if (document.hidden) {
        showViolationWarning('TAB_SWITCH', 'Tab switched away from compiler')
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [isMonitoring])

  // Handle window focus/blur (application switch)
  useEffect(() => {
    if (!isMonitoring) return

    const handleBlur = () => {
      showViolationWarning('APP_SWITCH', 'Switched away from compiler application')
    }

    window.addEventListener('blur', handleBlur)

    return () => {
      window.removeEventListener('blur', handleBlur)
    }
  }, [isMonitoring])

  const clearViolations = () => {
    setViolations([])
  }

  const getViolationIcon = (type) => {
    switch (type) {
      case 'TAB_SWITCH': return '🚫'
      case 'APP_SWITCH': return '⚠️'
      default: return '📋'
    }
  }

  const getViolationColor = (type) => {
    switch (type) {
      case 'TAB_SWITCH':
      case 'APP_SWITCH':
        return '#dc3545'
      default:
        return '#6c757d'
    }
  }

  return (
    <div className="tab-violation-monitor">
      {/* Floating Warning */}
      {showWarning && (
        <div className="floating-warning">
          <div className="warning-content">
            <span className="warning-icon">⚠️</span>
            <span className="warning-text">Tab/App Switch Detected!</span>
            <span className="warning-beep">🔊</span>
          </div>
        </div>
      )}

      {/* Monitor Controls */}
      <div className={`monitor-controls ${isMinimized ? 'minimized' : ''}`}>
        <div className="monitor-header">
          <div className="header-left">
            <h3>🔒 Switch Monitor</h3>
            {isMinimized && (
              <span className="compact-stats">
                ({violations.filter(v => ['TAB_SWITCH', 'APP_SWITCH'].includes(v.type)).length} violations)
              </span>
            )}
          </div>
          <div className="monitor-status">
            <span className={`status-indicator ${isMonitoring ? 'active' : 'inactive'}`}>
              {isMonitoring ? '🟢 Active' : '🔴 Inactive'}
            </span>
            <button
              className="btn btn-sm"
              onClick={() => setIsMinimized(!isMinimized)}
              title={isMinimized ? 'Maximize' : 'Minimize'}
            >
              {isMinimized ? '🔼' : '🔽'}
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Violation Statistics */}
            <div className="violation-stats">
              <div className="stat-item">
                <span className="stat-number">{violations.length}</span>
                <span className="stat-label">Total Switches</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">
                  {violations.filter(v => ['TAB_SWITCH', 'APP_SWITCH'].includes(v.type)).length}
                </span>
                <span className="stat-label">Violations</span>
              </div>
            </div>

            {/* Violation Log */}
            <div className="violation-log">
              <div className="log-header">
                <h4>📋 Switch Log</h4>
                {violations.length > 0 && (
                  <button className="btn btn-sm btn-secondary" onClick={clearViolations}>
                    Clear Log
                  </button>
                )}
              </div>
              
              <div className="log-content">
                {violations.length === 0 ? (
                  <div className="no-violations">No switches detected</div>
                ) : (
                  violations.map((violation) => (
                    <div
                      key={violation.id}
                      className="violation-item"
                      style={{ borderLeftColor: getViolationColor(violation.type) }}
                    >
                      <div className="violation-header">
                        <span className="violation-icon">
                          {getViolationIcon(violation.type)}
                        </span>
                        <span className="violation-type">
                          {violation.type.replace('_', ' ')}
                        </span>
                        <span className="violation-time">
                          {violation.timestamp}
                        </span>
                      </div>
                      <div className="violation-message">
                        {violation.message}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  )
}

export default TabViolationMonitor
