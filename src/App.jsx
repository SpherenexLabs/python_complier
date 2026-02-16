import { useState } from 'react'
import './App.css'
import PythonCompiler from './components/PythonCompiler'
import TabViolationMonitor from './components/TabViolationMonitor'

function App() {
  const [violations, setViolations] = useState([])

  const handleViolation = (violation) => {
    setViolations(prev => [violation, ...prev])
  }

  return (
    <div className="app">
      <TabViolationMonitor onViolation={handleViolation} />
      
      <header className="app-header">
        <h1>Python Compiler & Interpreter</h1>
        <p>A web-based Python compiler with lexer, parser, and interpreter</p>
        {violations.length > 0 && (
          <div className="violation-alert">
            ⚠️ {violations.filter(v => ['TAB_SWITCH', 'APP_SWITCH'].includes(v.type)).length} switch violation(s) detected
          </div>
        )}
      </header>
      <main>
        <PythonCompiler />
      </main>
    </div>
  )
}

export default App
