import React, { useState } from 'react'
import { PythonLexer, TokenType } from '../compiler/lexer.js'
import { PythonParser, NodeType } from '../compiler/parser.js'
import { PythonInterpreter } from '../compiler/interpreter.js'

const PythonCompiler = () => {
  const [sourceCode, setSourceCode] = useState(`# Python Compiler with YOLO Support
# This is a simplified version of computer vision code

# Mock YOLO object detection
model = YOLO('yolov8n.pt')
print("YOLO model loaded successfully!")

# Mock camera setup
cap = cv2.VideoCapture(0)
print("Camera initialized")

# Simulate a few frame processing iterations
for i in range(3):
    print(f"Processing frame {i + 1}")
    
    # Mock frame capture
    ret, frame = cap.read()
    if ret:
        print("Frame captured successfully")
        
        # Mock YOLO detection
        results = model(frame)
        annotated_frame = results[0].plot()
        
        # Mock display
        cv2.imshow('YOLO Object Detection', annotated_frame)
        
        # Mock key check
        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):
            print("Exit key 'q' pressed")
            break
    else:
        print("Failed to capture frame")

# Cleanup
cap.release()
cv2.destroyAllWindows()
print("Resources released successfully!")`)

  const [output, setOutput] = useState('')
  const [tokens, setTokens] = useState([])
  const [ast, setAst] = useState(null)
  const [isRunning, setIsRunning] = useState(false)
  const [compilationSteps, setCompilationSteps] = useState({
    lexer: '',
    parser: '',
    interpreter: ''
  })

  const formatTokens = (tokenList) => {
    return tokenList.map(token => {
      const typeStr = token.type.padEnd(15)
      const valueStr = token.value !== null ? String(token.value) : ''
      const locationStr = `${token.line}:${token.column}`
      return `${typeStr} | ${valueStr.padEnd(20)} | ${locationStr}`
    }).join('\n')
  }

  const formatAST = (node, depth = 0) => {
    const indent = '  '.repeat(depth)
    let result = `${indent}${node.type}`
    
    if (node.value !== null && node.value !== undefined) {
      result += `: ${node.value}`
    }
    
    result += '\n'
    
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        result += formatAST(child, depth + 1)
      }
    }
    
    return result
  }

  const runLexer = () => {
    try {
      const lexer = new PythonLexer(sourceCode)
      const tokenList = lexer.tokenize()
      setTokens(tokenList)
      
      const tokenOutput = `Total tokens: ${tokenList.length}\n\n` +
        'TYPE            | VALUE                | LOCATION\n' +
        '----------------|----------------------|---------\n' +
        formatTokens(tokenList)
      
      setCompilationSteps(prev => ({
        ...prev,
        lexer: tokenOutput
      }))
      
      return tokenList
    } catch (error) {
      const errorOutput = `Lexer Error: ${error.message}`
      setCompilationSteps(prev => ({
        ...prev,
        lexer: errorOutput
      }))
      throw error
    }
  }

  const runParser = (tokenList) => {
    try {
      const parser = new PythonParser(tokenList)
      const astTree = parser.parse()
      setAst(astTree)
      
      const astOutput = 'Abstract Syntax Tree (AST):\n\n' + formatAST(astTree)
      
      setCompilationSteps(prev => ({
        ...prev,
        parser: astOutput
      }))
      
      return astTree
    } catch (error) {
      const errorOutput = `Parser Error: ${error.message}`
      setCompilationSteps(prev => ({
        ...prev,
        parser: errorOutput
      }))
      throw error
    }
  }

  const runInterpreter = (astTree) => {
    try {
      const interpreter = new PythonInterpreter()
      const result = interpreter.interpret(astTree)
      
      let interpreterOutput = 'Execution Result:\n\n'
      
      if (result.success) {
        interpreterOutput += `✅ Execution completed successfully\n\nOutput:\n${result.output || '(no output)'}`
        setOutput(result.output || '(no output)')
      } else {
        interpreterOutput += `❌ Execution failed\n\nError: ${result.error}\n\nOutput before error:\n${result.output || '(no output)'}`
        setOutput(`Error: ${result.error}\n\nOutput before error:\n${result.output || '(no output)'}`)
      }
      
      setCompilationSteps(prev => ({
        ...prev,
        interpreter: interpreterOutput
      }))
      
      return result
    } catch (error) {
      const errorOutput = `Interpreter Error: ${error.message}`
      setCompilationSteps(prev => ({
        ...prev,
        interpreter: errorOutput
      }))
      throw error
    }
  }

  const compileAndRun = async () => {
    setIsRunning(true)
    setOutput('')
    setCompilationSteps({ lexer: '', parser: '', interpreter: '' })
    
    try {
      // Step 1: Lexical Analysis
      const tokenList = runLexer()
      
      // Step 2: Syntax Analysis
      const astTree = runParser(tokenList)
      
      // Step 3: Code Execution
      runInterpreter(astTree)
      
    } catch (error) {
      setOutput(`Compilation Error: ${error.message}`)
    } finally {
      setIsRunning(false)
    }
  }

  const clearOutput = () => {
    setOutput('')
    setTokens([])
    setAst(null)
    setCompilationSteps({ lexer: '', parser: '', interpreter: '' })
  }

  const loadExample = (exampleCode) => {
    const examples = {
      fibonacci: `def fibonacci(n):
    if n <= 1:
        return n
    else:
        return fibonacci(n-1) + fibonacci(n-2)

print("Fibonacci sequence:")
for i in range(6):
    print(fibonacci(i))`,
      
      calculator: `def add(a, b):
    return a + b

def multiply(a, b):
    return a * b

x = 10
y = 5
print("x =", x, "y =", y)
print("x + y =", add(x, y))
print("x * y =", multiply(x, y))
print("x ** y =", x ** y)`,
      
      lists: `# Working with lists
numbers = [1, 2, 3, 4, 5]
print("Original list:", numbers)

# List operations
doubled = []
for num in numbers:
    doubled = doubled + [num * 2]

print("Doubled numbers:", doubled)
print("List length:", len(doubled))

# String operations
message = "Hello, World!"
print("Message:", message)
print("Message length:", len(message))
print("Repeated:", message * 3)`,
      
      yolo: `# YOLO Object Detection Example
model = YOLO('yolov8n.pt')
cap = cv2.VideoCapture(0)

print("Starting YOLO detection...")

for i in range(5):
    ret, frame = cap.read()
    
    if ret:
        results = model(frame)
        annotated_frame = results[0].plot()
        
        cv2.imshow('YOLO Detection', annotated_frame)
        
        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):
            break
            
    print(f"Processed frame {i + 1}")

cap.release()
cv2.destroyAllWindows()
print("Detection complete!")`
    }
    
    setSourceCode(examples[exampleCode] || sourceCode)
  }

  return (
    <div className="compiler-container">
      <div className="editor-section">
        <div className="section-header">
          📝 Python Source Code Editor
        </div>
        <textarea
          className="code-editor"
          value={sourceCode}
          onChange={(e) => setSourceCode(e.target.value)}
          placeholder="Enter your Python code here..."
          spellCheck={false}
        />
        <div className="controls">
          <button 
            className="btn btn-primary" 
            onClick={compileAndRun}
            disabled={isRunning}
          >
            {isRunning ? '🔄 Compiling...' : '▶️ Compile & Run'}
          </button>
          <button className="btn btn-secondary" onClick={clearOutput}>
            🗑️ Clear Output
          </button>
          <select 
            className="btn btn-success"
            onChange={(e) => loadExample(e.target.value)}
            value=""
          >
            <option value="">📚 Load Example</option>
            <option value="yolo">🎯 YOLO Detection</option>
            <option value="fibonacci">🔢 Fibonacci</option>
            <option value="calculator">🧮 Calculator</option>
            <option value="lists">📝 Lists & Strings</option>
          </select>
        </div>
      </div>

      <div className="output-section">
        <div className="section-header">
          🖥️ Program Output
        </div>
        <div className="output-content">
          {output || 'Click "Compile & Run" to execute your Python code...'}
        </div>
      </div>

      {/* <div className="compiler-steps">
        <div className="step-card">
          <h3>🔤 Lexical Analysis (Tokenizer)</h3>
          <div className="step-content">
            {compilationSteps.lexer || 'Run the compiler to see tokenization results...'}
          </div>
        </div>

        <div className="step-card">
          <h3>🌳 Syntax Analysis (Parser)</h3>
          <div className="step-content">
            {compilationSteps.parser || 'Run the compiler to see AST generation...'}
          </div>
        </div>

        <div className="step-card">
          <h3>⚡ Code Execution (Interpreter)</h3>
          <div className="step-content">
            {compilationSteps.interpreter || 'Run the compiler to see execution results...'}
          </div>
        </div>
      </div> */}
    </div>
  )
}

export default PythonCompiler