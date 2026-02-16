/**
 * Python Lexer - Tokenizes Python source code
 */

export const TokenType = {
  // Literals
  NUMBER: 'NUMBER',
  STRING: 'STRING',
  BOOLEAN: 'BOOLEAN',
  NONE: 'NONE',
  
  // Identifiers and Keywords
  IDENTIFIER: 'IDENTIFIER',
  KEYWORD: 'KEYWORD',
  
  // Operators
  PLUS: 'PLUS',
  MINUS: 'MINUS',
  MULTIPLY: 'MULTIPLY',
  DIVIDE: 'DIVIDE',
  MODULO: 'MODULO',
  POWER: 'POWER',
  ASSIGN: 'ASSIGN',
  EQUALS: 'EQUALS',
  NOT_EQUALS: 'NOT_EQUALS',
  LESS_THAN: 'LESS_THAN',
  GREATER_THAN: 'GREATER_THAN',
  LESS_EQUAL: 'LESS_EQUAL',
  GREATER_EQUAL: 'GREATER_EQUAL',
  
  // Delimiters
  LEFT_PAREN: 'LEFT_PAREN',
  RIGHT_PAREN: 'RIGHT_PAREN',
  LEFT_BRACKET: 'LEFT_BRACKET',
  RIGHT_BRACKET: 'RIGHT_BRACKET',
  LEFT_BRACE: 'LEFT_BRACE',
  RIGHT_BRACE: 'RIGHT_BRACE',
  COMMA: 'COMMA',
  DOT: 'DOT',
  COLON: 'COLON',
  SEMICOLON: 'SEMICOLON',
  
  // Special
  NEWLINE: 'NEWLINE',
  INDENT: 'INDENT',
  DEDENT: 'DEDENT',
  EOF: 'EOF',
  
  // Logical
  AND: 'AND',
  OR: 'OR',
  NOT: 'NOT',
  
  // Bitwise
  BITWISE_AND: 'BITWISE_AND',
  BITWISE_OR: 'BITWISE_OR',
  BITWISE_XOR: 'BITWISE_XOR',
  BITWISE_NOT: 'BITWISE_NOT',
  LEFT_SHIFT: 'LEFT_SHIFT',
  RIGHT_SHIFT: 'RIGHT_SHIFT',
}

export class Token {
  constructor(type, value, line, column) {
    this.type = type
    this.value = value
    this.line = line
    this.column = column
  }
  
  toString() {
    return `Token(${this.type}, ${this.value}, ${this.line}:${this.column})`
  }
}

export class PythonLexer {
  constructor(source) {
    this.source = source
    this.position = 0
    this.line = 1
    this.column = 1
    this.tokens = []
    this.indentStack = [0]
    
    this.keywords = new Set([
      'and', 'as', 'assert', 'break', 'class', 'continue', 'def',
      'del', 'elif', 'else', 'except', 'False', 'finally', 'for',
      'from', 'global', 'if', 'import', 'in', 'is', 'lambda',
      'None', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
      'True', 'try', 'while', 'with', 'yield', 'print', 'input'
    ])
  }
  
  peek(offset = 0) {
    const pos = this.position + offset
    return pos >= this.source.length ? '\0' : this.source[pos]
  }
  
  advance() {
    if (this.position < this.source.length) {
      if (this.source[this.position] === '\n') {
        this.line++
        this.column = 1
      } else {
        this.column++
      }
      this.position++
    }
    return this.peek(-1)
  }
  
  skipWhitespace() {
    while (this.peek() === ' ' || this.peek() === '\t') {
      this.advance()
    }
  }
  
  readNumber() {
    let value = ''
    let hasDot = false
    let isHex = false
    let isOctal = false
    let isBinary = false
    
    // Check for special number formats
    if (this.peek() === '0') {
      if (this.peek(1) === 'x' || this.peek(1) === 'X') {
        // Hexadecimal
        isHex = true
        value += this.advance() // '0'
        value += this.advance() // 'x' or 'X'
        
        while (this.isHexDigit(this.peek())) {
          value += this.advance()
        }
        
        return parseInt(value, 16)
      } else if (this.peek(1) === 'b' || this.peek(1) === 'B') {
        // Binary
        isBinary = true
        value += this.advance() // '0'
        value += this.advance() // 'b' or 'B'
        
        while (this.peek() === '0' || this.peek() === '1') {
          value += this.advance()
        }
        
        return parseInt(value, 2)
      } else if (this.peek(1) === 'o' || this.peek(1) === 'O') {
        // Octal
        isOctal = true
        value += this.advance() // '0'
        value += this.advance() // 'o' or 'O'
        
        while (this.isOctalDigit(this.peek())) {
          value += this.advance()
        }
        
        return parseInt(value, 8)
      }
    }
    
    // Regular decimal number
    while (this.isDigit(this.peek()) || (this.peek() === '.' && !hasDot)) {
      if (this.peek() === '.') {
        hasDot = true
      }
      value += this.advance()
    }
    
    return hasDot ? parseFloat(value) : parseInt(value, 10)
  }
  
  isHexDigit(char) {
    return this.isDigit(char) || (char >= 'a' && char <= 'f') || (char >= 'A' && char <= 'F')
  }
  
  isOctalDigit(char) {
    return char >= '0' && char <= '7'
  }
  
  readString(quote) {
    let value = ''
    this.advance() // Skip opening quote
    
    while (this.peek() !== quote && this.peek() !== '\0') {
      if (this.peek() === '\\') {
        this.advance()
        const escaped = this.advance()
        switch (escaped) {
          case 'n': value += '\n'; break
          case 't': value += '\t'; break
          case 'r': value += '\r'; break
          case '\\': value += '\\'; break
          case quote: value += quote; break
          default: value += escaped; break
        }
      } else {
        value += this.advance()
      }
    }
    
    if (this.peek() === quote) {
      this.advance() // Skip closing quote
    }
    
    return value
  }
  
  readIdentifier() {
    let value = ''
    
    while (this.isAlphaNumeric(this.peek()) || this.peek() === '_') {
      value += this.advance()
    }
    
    return value
  }
  
  isDigit(char) {
    return char >= '0' && char <= '9'
  }
  
  isAlpha(char) {
    return (char >= 'a' && char <= 'z') || 
           (char >= 'A' && char <= 'Z') || 
           char === '_'
  }
  
  isAlphaNumeric(char) {
    return this.isAlpha(char) || this.isDigit(char)
  }
  
  addToken(type, value = null) {
    this.tokens.push(new Token(type, value, this.line, this.column))
  }
  
  handleIndentation() {
    let indentLevel = 0
    let pos = this.position
    
    // Count leading whitespace
    while (pos < this.source.length && (this.source[pos] === ' ' || this.source[pos] === '\t')) {
      indentLevel += this.source[pos] === '\t' ? 4 : 1
      pos++
    }
    
    // Skip empty lines and comments
    if (pos >= this.source.length || this.source[pos] === '\n' || this.source[pos] === '#') {
      return
    }
    
    const currentIndent = this.indentStack[this.indentStack.length - 1]
    
    if (indentLevel > currentIndent) {
      this.indentStack.push(indentLevel)
      this.addToken(TokenType.INDENT)
    } else if (indentLevel < currentIndent) {
      while (this.indentStack.length > 1 && this.indentStack[this.indentStack.length - 1] > indentLevel) {
        this.indentStack.pop()
        this.addToken(TokenType.DEDENT)
      }
    }
  }
  
  tokenize() {
    let atLineStart = true
    
    while (this.position < this.source.length) {
      if (atLineStart) {
        this.handleIndentation()
        atLineStart = false
      }
      
      const char = this.peek()
      
      if (char === '\0') break
      
      // Skip whitespace
      if (char === ' ' || char === '\t') {
        this.skipWhitespace()
        continue
      }
      
      // Handle newlines
      if (char === '\n') {
        this.addToken(TokenType.NEWLINE)
        this.advance()
        atLineStart = true
        continue
      }
      
      // Skip comments
      if (char === '#') {
        while (this.peek() !== '\n' && this.peek() !== '\0') {
          this.advance()
        }
        continue
      }
      
      // Numbers
      if (this.isDigit(char)) {
        const value = this.readNumber()
        this.addToken(TokenType.NUMBER, value)
        continue
      }
      
      // Strings
      if (char === '"' || char === "'") {
        const value = this.readString(char)
        this.addToken(TokenType.STRING, value)
        continue
      }
      
      // Identifiers and keywords
      if (this.isAlpha(char)) {
        const value = this.readIdentifier()
        const type = this.keywords.has(value) ? TokenType.KEYWORD : TokenType.IDENTIFIER
        
        // Handle special boolean/None values
        if (value === 'True' || value === 'False') {
          this.addToken(TokenType.BOOLEAN, value === 'True')
        } else if (value === 'None') {
          this.addToken(TokenType.NONE, null)
        } else {
          this.addToken(type, value)
        }
        continue
      }
      
      // Two-character operators
      if (char === '=' && this.peek(1) === '=') {
        this.advance()
        this.advance()
        this.addToken(TokenType.EQUALS)
        continue
      }
      
      if (char === '!' && this.peek(1) === '=') {
        this.advance()
        this.advance()
        this.addToken(TokenType.NOT_EQUALS)
        continue
      }
      
      if (char === '<' && this.peek(1) === '=') {
        this.advance()
        this.advance()
        this.addToken(TokenType.LESS_EQUAL)
        continue
      }
      
      if (char === '>' && this.peek(1) === '=') {
        this.advance()
        this.advance()
        this.addToken(TokenType.GREATER_EQUAL)
        continue
      }
      
      if (char === '*' && this.peek(1) === '*') {
        this.advance()
        this.advance()
        this.addToken(TokenType.POWER)
        continue
      }
      
      if (char === '<' && this.peek(1) === '<') {
        this.advance()
        this.advance()
        this.addToken(TokenType.LEFT_SHIFT)
        continue
      }
      
      if (char === '>' && this.peek(1) === '>') {
        this.advance()
        this.advance()
        this.addToken(TokenType.RIGHT_SHIFT)
        continue
      }
      
      // Single-character operators and delimiters
      switch (char) {
        case '+': this.advance(); this.addToken(TokenType.PLUS); break
        case '-': this.advance(); this.addToken(TokenType.MINUS); break
        case '*': this.advance(); this.addToken(TokenType.MULTIPLY); break
        case '/': this.advance(); this.addToken(TokenType.DIVIDE); break
        case '%': this.advance(); this.addToken(TokenType.MODULO); break
        case '=': this.advance(); this.addToken(TokenType.ASSIGN); break
        case '<': this.advance(); this.addToken(TokenType.LESS_THAN); break
        case '>': this.advance(); this.addToken(TokenType.GREATER_THAN); break
        case '(': this.advance(); this.addToken(TokenType.LEFT_PAREN); break
        case ')': this.advance(); this.addToken(TokenType.RIGHT_PAREN); break
        case '[': this.advance(); this.addToken(TokenType.LEFT_BRACKET); break
        case ']': this.advance(); this.addToken(TokenType.RIGHT_BRACKET); break
        case '{': this.advance(); this.addToken(TokenType.LEFT_BRACE); break
        case '}': this.advance(); this.addToken(TokenType.RIGHT_BRACE); break
        case ',': this.advance(); this.addToken(TokenType.COMMA); break
        case '.': this.advance(); this.addToken(TokenType.DOT); break
        case ':': this.advance(); this.addToken(TokenType.COLON); break
        case ';': this.advance(); this.addToken(TokenType.SEMICOLON); break
        case '&': this.advance(); this.addToken(TokenType.BITWISE_AND); break
        case '|': this.advance(); this.addToken(TokenType.BITWISE_OR); break
        case '^': this.advance(); this.addToken(TokenType.BITWISE_XOR); break
        case '~': this.advance(); this.addToken(TokenType.BITWISE_NOT); break
        default:
          throw new Error(`Unexpected character: ${char} at line ${this.line}, column ${this.column}`)
      }
    }
    
    // Add dedents for remaining indentation levels
    while (this.indentStack.length > 1) {
      this.indentStack.pop()
      this.addToken(TokenType.DEDENT)
    }
    
    this.addToken(TokenType.EOF)
    return this.tokens
  }
}