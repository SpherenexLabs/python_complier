/**
 * Python Interpreter - Executes the Abstract Syntax Tree (AST)
 */

import { NodeType } from './parser.js'
import { TokenType } from './lexer.js'

export class PythonValue {
  constructor(type, value) {
    this.type = type
    this.value = value
  }
  
  toString() {
    if (this.type === 'string') {
      return this.value
    }
    if (this.type === 'boolean') {
      return this.value ? 'True' : 'False'
    }
    if (this.type === 'none') {
      return 'None'
    }
    if (this.type === 'list') {
      return `[${this.value.map(v => v.toString()).join(', ')}]`
    }
    return String(this.value)
  }
  
  toBool() {
    switch (this.type) {
      case 'boolean': return this.value
      case 'number': return this.value !== 0
      case 'string': return this.value.length > 0
      case 'list': return this.value.length > 0
      case 'none': return false
      default: return true
    }
  }
  
  toNumber() {
    switch (this.type) {
      case 'number': return this.value
      case 'boolean': return this.value ? 1 : 0
      case 'string': {
        const num = parseFloat(this.value)
        if (isNaN(num)) throw new Error(`Cannot convert '${this.value}' to number`)
        return num
      }
      default: throw new Error(`Cannot convert ${this.type} to number`)
    }
  }
}

export class Environment {
  constructor(parent = null) {
    this.parent = parent
    this.variables = new Map()
    this.functions = new Map()
  }
  
  define(name, value) {
    this.variables.set(name, value)
  }
  
  defineFunction(name, func) {
    this.functions.set(name, func)
  }
  
  get(name) {
    if (this.variables.has(name)) {
      return this.variables.get(name)
    }
    if (this.parent) {
      return this.parent.get(name)
    }
    throw new Error(`Undefined variable: ${name}`)
  }
  
  getFunction(name) {
    if (this.functions.has(name)) {
      return this.functions.get(name)
    }
    if (this.parent) {
      return this.parent.getFunction(name)
    }
    return null
  }
  
  set(name, value) {
    if (this.variables.has(name)) {
      this.variables.set(name, value)
      return
    }
    if (this.parent) {
      try {
        this.parent.set(name, value)
        return
      } catch (e) {
        // Variable not found in parent, define in current scope
      }
    }
    this.variables.set(name, value)
  }
}

export class PythonFunction {
  constructor(name, parameters, body, environment) {
    this.name = name
    this.parameters = parameters
    this.body = body
    this.closure = environment
  }
  
  call(interpreter, args) {
    const environment = new Environment(this.closure)
    
    // Bind parameters to arguments
    for (let i = 0; i < this.parameters.length; i++) {
      const param = this.parameters[i].value
      const arg = i < args.length ? args[i] : new PythonValue('none', null)
      environment.define(param, arg)
    }
    
    try {
      interpreter.executeBlock(this.body.children, environment)
      return new PythonValue('none', null) // Default return value
    } catch (returnValue) {
      if (returnValue instanceof ReturnException) {
        return returnValue.value
      }
      throw returnValue
    }
  }
}

export class ReturnException extends Error {
  constructor(value) {
    super()
    this.value = value
  }
}

export class PythonInterpreter {
  constructor() {
    this.globalEnv = new Environment()
    this.environment = this.globalEnv
    this.output = []
    
    // Add built-in functions
    this.addBuiltins()
  }
  
  addBuiltins() {
    // Built-in print function
    this.globalEnv.defineFunction('print', {
      call: (interpreter, args) => {
        const output = args.map(arg => arg.toString()).join(' ')
        this.output.push(output)
        return new PythonValue('none', null)
      }
    })
    
    // Built-in len function
    this.globalEnv.defineFunction('len', {
      call: (interpreter, args) => {
        if (args.length !== 1) {
          throw new Error('len() takes exactly one argument')
        }
        const arg = args[0]
        if (arg.type === 'string') {
          return new PythonValue('number', arg.value.length)
        }
        if (arg.type === 'list') {
          return new PythonValue('number', arg.value.length)
        }
        throw new Error(`object of type '${arg.type}' has no len()`)
      }
    })
    
    // Built-in range function (simple implementation)
    this.globalEnv.defineFunction('range', {
      call: (interpreter, args) => {
        if (args.length === 1) {
          const end = args[0].toNumber()
          const values = []
          for (let i = 0; i < end; i++) {
            values.push(new PythonValue('number', i))
          }
          return new PythonValue('list', values)
        }
        if (args.length === 2) {
          const start = args[0].toNumber()
          const end = args[1].toNumber()
          const values = []
          for (let i = start; i < end; i++) {
            values.push(new PythonValue('number', i))
          }
          return new PythonValue('list', values)
        }
        throw new Error('range() takes 1 or 2 arguments')
      }
    })
    
    // Built-in ord function
    this.globalEnv.defineFunction('ord', {
      call: (interpreter, args) => {
        if (args.length !== 1) {
          throw new Error('ord() takes exactly one argument')
        }
        const arg = args[0]
        if (arg.type !== 'string') {
          throw new Error('ord() expected a string argument')
        }
        if (arg.value.length !== 1) {
          throw new Error('ord() expected a string of length 1')
        }
        return new PythonValue('number', arg.value.charCodeAt(0))
      }
    })
    
    // Built-in chr function
    this.globalEnv.defineFunction('chr', {
      call: (interpreter, args) => {
        if (args.length !== 1) {
          throw new Error('chr() takes exactly one argument')
        }
        const arg = args[0]
        const code = arg.toNumber()
        if (code < 0 || code > 1114111) {
          throw new Error('chr() arg not in range(0x110000)')
        }
        return new PythonValue('string', String.fromCharCode(code))
      }
    })
    
    // Mock YOLO function
    this.globalEnv.defineFunction('YOLO', {
      call: (interpreter, args) => {
        // Return a callable YOLO model object
        return new PythonValue('callable', {
          type: 'YOLO_model',
          call: (frameArgs) => {
            // Return detection results
            return new PythonValue('list', [
              new PythonValue('object', { 
                type: 'detection_results',
                plot: () => new PythonValue('object', { type: 'annotated_frame' })
              })
            ])
          }
        })
      }
    })
    
    // Add cv2 as a mock module
    const cv2Module = new PythonValue('module', {
      name: 'cv2',
      VideoCapture: (arg) => {
        // Return a VideoCapture instance
        return new PythonValue('object', {
          type: 'VideoCapture_instance',
          read: () => new PythonValue('list', [
            new PythonValue('boolean', true),
            new PythonValue('object', { type: 'frame' })
          ]),
          release: () => new PythonValue('none', null)
        })
      },
      imshow: (title, image) => {
        this.output.push(`[CV2] Showing window: ${title ? title.toString() : 'Window'}`)
        return new PythonValue('none', null)
      },
      waitKey: (delay) => {
        return new PythonValue('number', 113) // ASCII for 'q'
      },
      destroyAllWindows: () => {
        this.output.push('[CV2] All windows destroyed')
        return new PythonValue('none', null)
      },
      resize: (img, size) => {
        return new PythonValue('object', { type: 'resized_image' })
      }
    })
    
    this.globalEnv.define('cv2', cv2Module)
  }
  
  interpret(ast) {
    this.output = [] // Clear previous output
    try {
      this.execute(ast)
      return {
        success: true,
        output: this.output.join('\n'),
        error: null
      }
    } catch (error) {
      return {
        success: false,
        output: this.output.join('\n'),
        error: error.message
      }
    }
  }
  
  execute(node) {
    switch (node.type) {
      case NodeType.PROGRAM:
        return this.executeBlock(node.children, this.environment)
      
      case NodeType.BLOCK:
        return this.executeBlock(node.children, this.environment)
      
      case NodeType.ASSIGNMENT:
        return this.executeAssignment(node)
      
      case NodeType.EXPRESSION_STMT:
        return this.execute(node.children[0])
      
      case NodeType.IF_STMT:
        return this.executeIfStatement(node)
      
      case NodeType.WHILE_STMT:
        return this.executeWhileStatement(node)
      
      case NodeType.FOR_STMT:
        return this.executeForStatement(node)
      
      case NodeType.FUNCTION_DEF:
        return this.executeFunctionDefinition(node)
      
      case NodeType.RETURN_STMT:
        return this.executeReturnStatement(node)
      
      case NodeType.PRINT_STMT:
        return this.executePrintStatement(node)
      
      case NodeType.PASS_STMT:
        return new PythonValue('none', null)
      
      case NodeType.BINARY_OP:
        return this.executeBinaryOperation(node)
      
      case NodeType.UNARY_OP:
        return this.executeUnaryOperation(node)
      
      case NodeType.CALL:
        return this.executeCall(node)
      
      case NodeType.IDENTIFIER:
        return this.environment.get(node.value)
      
      case NodeType.NUMBER:
        return new PythonValue('number', node.value)
      
      case NodeType.STRING:
        return new PythonValue('string', node.value)
      
      case NodeType.BOOLEAN:
        return new PythonValue('boolean', node.value)
      
      case NodeType.NONE:
        return new PythonValue('none', null)
      
      case NodeType.LIST:
        return this.executeList(node)
      
      case NodeType.IMPORT_STMT:
        return this.executeImport(node)
      
      case NodeType.FROM_IMPORT_STMT:
        return this.executeFromImport(node)
      
      case NodeType.BREAK_STMT:
      case NodeType.CONTINUE_STMT:
        return new PythonValue('none', null) // Handle in loops
      
      case NodeType.MULTIPLE_ASSIGN:
        return this.executeMultipleAssignment(node)
      
      case NodeType.ATTRIBUTE_ACCESS:
        return this.executeAttributeAccess(node)
      
      case NodeType.INDEX_ACCESS:
        return this.executeIndexAccess(node)
      
      default:
        throw new Error(`Unknown node type: ${node.type}`)
    }
  }
  
  executeBlock(statements, environment) {
    const previous = this.environment
    this.environment = environment
    
    try {
      let result = new PythonValue('none', null)
      for (const stmt of statements) {
        result = this.execute(stmt)
      }
      return result
    } finally {
      this.environment = previous
    }
  }
  
  executeAssignment(node) {
    const name = node.children[0].value
    const value = this.execute(node.children[1])
    this.environment.set(name, value)
    return value
  }
  
  executeIfStatement(node) {
    const condition = this.execute(node.children[0])
    
    if (condition.toBool()) {
      return this.execute(node.children[1])
    }
    
    // Handle elif/else branches
    for (let i = 2; i < node.children.length; i += 2) {
      if (i + 1 < node.children.length) {
        // elif condition
        const elifCondition = this.execute(node.children[i])
        if (elifCondition.toBool()) {
          return this.execute(node.children[i + 1])
        }
      } else {
        // else branch
        return this.execute(node.children[i])
      }
    }
    
    return new PythonValue('none', null)
  }
  
  executeWhileStatement(node) {
    let result = new PythonValue('none', null)
    
    while (this.execute(node.children[0]).toBool()) {
      result = this.execute(node.children[1])
    }
    
    return result
  }
  
  executeForStatement(node) {
    const variable = node.children[0].value
    const iterable = this.execute(node.children[1])
    const body = node.children[2]
    
    let result = new PythonValue('none', null)
    
    if (iterable.type === 'list') {
      for (const item of iterable.value) {
        this.environment.set(variable, item)
        result = this.execute(body)
      }
    } else if (iterable.type === 'string') {
      for (const char of iterable.value) {
        this.environment.set(variable, new PythonValue('string', char))
        result = this.execute(body)
      }
    } else {
      throw new Error(`'${iterable.type}' object is not iterable`)
    }
    
    return result
  }
  
  executeFunctionDefinition(node) {
    const name = node.value
    const params = node.children.slice(0, -1) // All but the last child
    const body = node.children[node.children.length - 1] // Last child is the body
    
    const func = new PythonFunction(name, params, body, this.environment)
    this.environment.defineFunction(name, func)
    
    return new PythonValue('none', null)
  }
  
  executeReturnStatement(node) {
    const value = node.children.length > 0 
      ? this.execute(node.children[0]) 
      : new PythonValue('none', null)
    
    throw new ReturnException(value)
  }
  
  executePrintStatement(node) {
    const args = node.children.map(child => this.execute(child))
    const output = args.map(arg => arg.toString()).join(' ')
    this.output.push(output)
    return new PythonValue('none', null)
  }
  
  executeList(node) {
    const elements = node.children.map(child => this.execute(child))
    return new PythonValue('list', elements)
  }
  
  executeImport(node) {
    // For now, just create a mock module object
    const moduleName = node.value
    const mockModule = new PythonValue('module', {
      name: moduleName,
      // Add mock methods for common libraries
      VideoCapture: (arg) => new PythonValue('object', { type: 'VideoCapture', id: arg }),
      imshow: () => new PythonValue('none', null),
      waitKey: () => new PythonValue('number', 1),
      destroyAllWindows: () => new PythonValue('none', null),
      resize: (img, size) => new PythonValue('object', { type: 'image', size })
    })
    
    this.environment.set(moduleName, mockModule)
    return new PythonValue('none', null)
  }
  
  executeFromImport(node) {
    // Mock implementation
    const moduleName = node.value
    for (const child of node.children) {
      const importName = child.value
      // Create a mock function
      this.environment.set(importName, new PythonValue('function', importName))
    }
    return new PythonValue('none', null)
  }
  
  executeMultipleAssignment(node) {
    const targets = node.children.slice(0, -1) // All but the last
    const value = this.execute(node.children[node.children.length - 1]) // Last child
    
    // For now, handle simple case where value is a list or tuple
    if (value.type === 'list') {
      for (let i = 0; i < targets.length && i < value.value.length; i++) {
        const targetName = targets[i].value
        this.environment.set(targetName, value.value[i])
      }
    } else {
      // If not a list, assign the same value to all targets
      for (const target of targets) {
        const targetName = target.value
        this.environment.set(targetName, value)
      }
    }
    
    return value
  }
  
  executeAttributeAccess(node) {
    const object = this.execute(node.children[0])
    const attributeName = node.value
    
    // Handle module attribute access (e.g., cv2.VideoCapture)
    if (object.type === 'module' && object.value[attributeName]) {
      const attr = object.value[attributeName]
      
      // For cv2 functions, wrap them properly
      if (object.value.name === 'cv2') {
        return new PythonValue('callable', {
          type: 'cv2_function',
          name: attributeName,
          func: attr,
          call: (args) => {
            try {
              const result = attr.apply(this, args)
              return result instanceof PythonValue ? result : new PythonValue('object', result)
            } catch (e) {
              return new PythonValue('none', null)
            }
          }
        })
      }
      
      if (typeof attr === 'function') {
        // Return a callable function
        return new PythonValue('callable', {
          type: 'module_function',
          call: (args) => {
            const result = attr(...args.map(arg => arg.value))
            return result instanceof PythonValue ? result : new PythonValue('object', result)
          }
        })
      }
      
      return new PythonValue('object', attr)
    }
    
    if (object.type === 'object' || object.type === 'VideoCapture_instance') {
      // Return a method that can be called
      return new PythonValue('callable', {
        type: 'method',
        call: (args) => {
          // Handle specific methods
          if (attributeName === 'read') {
            return new PythonValue('list', [
              new PythonValue('boolean', true),
              new PythonValue('object', { type: 'frame' })
            ])
          }
          
          if (attributeName === 'release') {
            return new PythonValue('none', null)
          }
          
          if (attributeName === 'plot') {
            return new PythonValue('object', { type: 'annotated_frame' })
          }
          
          return new PythonValue('object', { type: 'method_result' })
        }
      })
    }
    
    // Default case
    return new PythonValue('none', null)
  }
  
  executeIndexAccess(node) {
    const object = this.execute(node.children[0])
    const index = this.execute(node.children[1])
    
    if (object.type === 'list') {
      const idx = Math.floor(index.toNumber())
      if (idx >= 0 && idx < object.value.length) {
        return object.value[idx]
      }
      throw new Error('list index out of range')
    }
    
    if (object.type === 'string') {
      const idx = Math.floor(index.toNumber())
      if (idx >= 0 && idx < object.value.length) {
        return new PythonValue('string', object.value[idx])
      }
      throw new Error('string index out of range')
    }
    
    // Mock for other objects
    return new PythonValue('object', { type: 'indexed_result' })
  }
  
  executeCall(node) {
    const callee = node.children[0]
    const args = node.children.slice(1).map(argNode => this.execute(argNode.children[0]))
    
    if (callee.type === NodeType.IDENTIFIER) {
      // First check if it's a built-in function
      const func = this.environment.getFunction(callee.value)
      if (func) {
        return func.call(this, args)
      }
      
      // Then check if it's a variable that might be callable
      try {
        const funcVar = this.environment.get(callee.value)
        
        if (funcVar.type === 'callable') {
          if (funcVar.value.call) {
            // Call the callable object
            return funcVar.value.call(args)
          }
          if (funcVar.value.func) {
            // Direct function call for cv2 functions
            const result = funcVar.value.func.apply(this, args)
            return result instanceof PythonValue ? result : new PythonValue('object', result)
          }
        }
        
        if (funcVar.type === 'function') {
          // Mock function call
          return new PythonValue('object', { type: 'function_result' })
        }
        
        throw new Error(`'${callee.value}' is not a function`)
      } catch (e) {
        throw new Error(`'${callee.value}' is not a function`)
      }
    }
    
    if (callee.type === NodeType.ATTRIBUTE_ACCESS) {
      // Method call (e.g., obj.method())
      const object = this.execute(callee.children[0])
      const methodName = callee.value
      
      // Handle different method calls
      if (object.type === 'module' && object.value[methodName]) {
        // Module function call (e.g., cv2.VideoCapture())
        const moduleFunc = object.value[methodName]
        if (typeof moduleFunc === 'function') {
          try {
            const result = moduleFunc.apply(this, args)
            return result instanceof PythonValue ? result : new PythonValue('object', result)
          } catch (e) {
            return new PythonValue('none', null)
          }
        }
      }
      
      if (object.type === 'callable' && object.value.call) {
        // Handle callable object method call
        return object.value.call(args)
      }
      
      if (object.type === 'object' || object.type === 'VideoCapture_instance') {
        // Mock method calls for different types
        if (methodName === 'read' && args.length === 0) {
          // Mock cv2 VideoCapture.read()
          return new PythonValue('list', [
            new PythonValue('boolean', true),
            new PythonValue('object', { type: 'frame' })
          ])
        }
        
        if (methodName === 'plot' && args.length === 0) {
          // Mock YOLO results.plot()
          return new PythonValue('object', { type: 'annotated_frame' })
        }
        
        if (methodName === 'release' && args.length === 0) {
          // Mock cv2 VideoCapture.release()
          return new PythonValue('none', null)
        }
        
        if (methodName === 'resize') {
          // Mock cv2.resize()
          return new PythonValue('object', { type: 'resized_image' })
        }
      }
      
      // Default mock method call
      return new PythonValue('object', { type: 'method_result' })
    }
    
    throw new Error('Invalid function call')
  }
  
  executeBinaryOperation(node) {
    const left = this.execute(node.children[0])
    const right = this.execute(node.children[1])
    const operator = node.value
    
    switch (operator) {
      case TokenType.PLUS:
        if (left.type === 'number' && right.type === 'number') {
          return new PythonValue('number', left.value + right.value)
        }
        if (left.type === 'string' || right.type === 'string') {
          return new PythonValue('string', left.toString() + right.toString())
        }
        if (left.type === 'list' && right.type === 'list') {
          return new PythonValue('list', [...left.value, ...right.value])
        }
        throw new Error(`Cannot add ${left.type} and ${right.type}`)
      
      case TokenType.MINUS:
        return new PythonValue('number', left.toNumber() - right.toNumber())
      
      case TokenType.MULTIPLY:
        if (left.type === 'number' && right.type === 'number') {
          return new PythonValue('number', left.value * right.value)
        }
        if ((left.type === 'string' && right.type === 'number') ||
            (left.type === 'number' && right.type === 'string')) {
          const str = left.type === 'string' ? left.value : right.value
          const num = left.type === 'number' ? left.value : right.value
          return new PythonValue('string', str.repeat(Math.max(0, num)))
        }
        throw new Error(`Cannot multiply ${left.type} and ${right.type}`)
      
      case TokenType.DIVIDE:
        const rightNum = right.toNumber()
        if (rightNum === 0) throw new Error('Division by zero')
        return new PythonValue('number', left.toNumber() / rightNum)
      
      case TokenType.MODULO:
        const rightMod = right.toNumber()
        if (rightMod === 0) throw new Error('Modulo by zero')
        return new PythonValue('number', left.toNumber() % rightMod)
      
      case TokenType.POWER:
        return new PythonValue('number', Math.pow(left.toNumber(), right.toNumber()))
      
      case TokenType.EQUALS:
        return new PythonValue('boolean', this.isEqual(left, right))
      
      case TokenType.NOT_EQUALS:
        return new PythonValue('boolean', !this.isEqual(left, right))
      
      case TokenType.LESS_THAN:
        return new PythonValue('boolean', left.toNumber() < right.toNumber())
      
      case TokenType.GREATER_THAN:
        return new PythonValue('boolean', left.toNumber() > right.toNumber())
      
      case TokenType.LESS_EQUAL:
        return new PythonValue('boolean', left.toNumber() <= right.toNumber())
      
      case TokenType.GREATER_EQUAL:
        return new PythonValue('boolean', left.toNumber() >= right.toNumber())
      
      case 'and':
        return new PythonValue('boolean', left.toBool() && right.toBool())
      
      case 'or':
        return new PythonValue('boolean', left.toBool() || right.toBool())
      
      case TokenType.BITWISE_AND:
        return new PythonValue('number', Math.floor(left.toNumber()) & Math.floor(right.toNumber()))
      
      case TokenType.BITWISE_OR:
        return new PythonValue('number', Math.floor(left.toNumber()) | Math.floor(right.toNumber()))
      
      case TokenType.BITWISE_XOR:
        return new PythonValue('number', Math.floor(left.toNumber()) ^ Math.floor(right.toNumber()))
      
      case TokenType.LEFT_SHIFT:
        return new PythonValue('number', Math.floor(left.toNumber()) << Math.floor(right.toNumber()))
      
      case TokenType.RIGHT_SHIFT:
        return new PythonValue('number', Math.floor(left.toNumber()) >> Math.floor(right.toNumber()))
      
      default:
        throw new Error(`Unknown binary operator: ${operator}`)
    }
  }
  
  executeUnaryOperation(node) {
    const operand = this.execute(node.children[0])
    const operator = node.value
    
    switch (operator) {
      case TokenType.MINUS:
        return new PythonValue('number', -operand.toNumber())
      
      case 'not':
        return new PythonValue('boolean', !operand.toBool())
      
      case TokenType.BITWISE_NOT:
        return new PythonValue('number', ~Math.floor(operand.toNumber()))
      
      default:
        throw new Error(`Unknown unary operator: ${operator}`)
    }
  }
  
  isEqual(left, right) {
    if (left.type !== right.type) return false
    
    if (left.type === 'list') {
      if (left.value.length !== right.value.length) return false
      for (let i = 0; i < left.value.length; i++) {
        if (!this.isEqual(left.value[i], right.value[i])) return false
      }
      return true
    }
    
    return left.value === right.value
  }
}