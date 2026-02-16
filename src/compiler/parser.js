/**
 * Python Parser - Generates Abstract Syntax Tree (AST) from tokens
 */

import { TokenType } from './lexer.js'

// AST Node Types
export class ASTNode {
  constructor(type, value = null) {
    this.type = type
    this.value = value
    this.children = []
  }
  
  addChild(child) {
    this.children.push(child)
    return this
  }
}

export const NodeType = {
  PROGRAM: 'PROGRAM',
  BLOCK: 'BLOCK',
  
  // Statements
  ASSIGNMENT: 'ASSIGNMENT',
  EXPRESSION_STMT: 'EXPRESSION_STMT',
  IF_STMT: 'IF_STMT',
  WHILE_STMT: 'WHILE_STMT',
  FOR_STMT: 'FOR_STMT',
  FUNCTION_DEF: 'FUNCTION_DEF',
  RETURN_STMT: 'RETURN_STMT',
  PRINT_STMT: 'PRINT_STMT',
  PASS_STMT: 'PASS_STMT',
  
  // Expressions
  BINARY_OP: 'BINARY_OP',
  UNARY_OP: 'UNARY_OP',
  CALL: 'CALL',
  IDENTIFIER: 'IDENTIFIER',
  NUMBER: 'NUMBER',
  STRING: 'STRING',
  BOOLEAN: 'BOOLEAN',
  NONE: 'NONE',
  LIST: 'LIST',
  DICT: 'DICT',
  
  // Others
  PARAMETER: 'PARAMETER',
  ARGUMENT: 'ARGUMENT',
  IMPORT_STMT: 'IMPORT_STMT',
  FROM_IMPORT_STMT: 'FROM_IMPORT_STMT',
  BREAK_STMT: 'BREAK_STMT',
  CONTINUE_STMT: 'CONTINUE_STMT',
  MULTIPLE_ASSIGN: 'MULTIPLE_ASSIGN',
  ATTRIBUTE_ACCESS: 'ATTRIBUTE_ACCESS',
  INDEX_ACCESS: 'INDEX_ACCESS',
}

export class PythonParser {
  constructor(tokens) {
    this.tokens = tokens
    this.current = 0
  }
  
  peek(offset = 0) {
    const index = this.current + offset
    return index < this.tokens.length ? this.tokens[index] : this.tokens[this.tokens.length - 1]
  }
  
  advance() {
    if (this.current < this.tokens.length - 1) {
      this.current++
    }
    return this.tokens[this.current - 1]
  }
  
  isAtEnd() {
    return this.peek().type === TokenType.EOF
  }
  
  check(type) {
    if (this.isAtEnd()) return false
    return this.peek().type === type
  }
  
  match(...types) {
    for (const type of types) {
      if (this.check(type)) {
        this.advance()
        return true
      }
    }
    return false
  }
  
  consume(type, message) {
    if (this.check(type)) return this.advance()
    throw new Error(`${message}. Got ${this.peek().type} at line ${this.peek().line}`)
  }
  
  skipNewlines() {
    while (this.match(TokenType.NEWLINE)) {
      // Skip newlines
    }
  }
  
  parse() {
    const program = new ASTNode(NodeType.PROGRAM)
    
    this.skipNewlines()
    
    while (!this.isAtEnd()) {
      if (this.check(TokenType.NEWLINE)) {
        this.advance()
        continue
      }
      
      const stmt = this.statement()
      if (stmt) {
        program.addChild(stmt)
      }
      
      this.skipNewlines()
    }
    
    return program
  }
  
  statement() {
    try {
      if (this.check(TokenType.KEYWORD)) {
        const keyword = this.peek().value
        
        switch (keyword) {
          case 'def': return this.functionDefinition()
          case 'if': return this.ifStatement()
          case 'while': return this.whileStatement()
          case 'for': return this.forStatement()
          case 'return': return this.returnStatement()
          case 'print': return this.printStatement()
          case 'pass': return this.passStatement()
          case 'import': return this.importStatement()
          case 'from': return this.fromImportStatement()
          case 'break': return this.breakStatement()
          case 'continue': return this.continueStatement()
          default:
            throw new Error(`Unexpected keyword: ${keyword}`)
        }
      }
      
      // Check for assignment
      if (this.check(TokenType.IDENTIFIER) && this.peek(1).type === TokenType.ASSIGN) {
        return this.assignment()
      }
      
      // Check for multiple assignment (e.g., a, b = some_function())
      if (this.check(TokenType.IDENTIFIER) && this.peek(1).type === TokenType.COMMA) {
        return this.multipleAssignment()
      }
      
      // Expression statement
      return this.expressionStatement()
    } catch (error) {
      throw new Error(`Parse error in statement: ${error.message}`)
    }
  }
  
  functionDefinition() {
    this.consume(TokenType.KEYWORD, "Expected 'def'")
    const name = this.consume(TokenType.IDENTIFIER, "Expected function name").value
    
    this.consume(TokenType.LEFT_PAREN, "Expected '(' after function name")
    
    const params = []
    if (!this.check(TokenType.RIGHT_PAREN)) {
      do {
        const param = this.consume(TokenType.IDENTIFIER, "Expected parameter name").value
        params.push(new ASTNode(NodeType.PARAMETER, param))
      } while (this.match(TokenType.COMMA))
    }
    
    this.consume(TokenType.RIGHT_PAREN, "Expected ')' after parameters")
    this.consume(TokenType.COLON, "Expected ':' after function signature")
    
    const body = this.block()
    
    const func = new ASTNode(NodeType.FUNCTION_DEF, name)
    params.forEach(param => func.addChild(param))
    func.addChild(body)
    
    return func
  }
  
  ifStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'if'")
    const condition = this.expression()
    this.consume(TokenType.COLON, "Expected ':' after if condition")
    
    const thenBranch = this.block()
    
    const ifNode = new ASTNode(NodeType.IF_STMT)
    ifNode.addChild(condition)
    ifNode.addChild(thenBranch)
    
    // Handle elif and else
    while (this.check(TokenType.KEYWORD) && this.peek().value === 'elif') {
      this.advance() // consume 'elif'
      const elifCondition = this.expression()
      this.consume(TokenType.COLON, "Expected ':' after elif condition")
      const elifBranch = this.block()
      
      ifNode.addChild(elifCondition)
      ifNode.addChild(elifBranch)
    }
    
    if (this.check(TokenType.KEYWORD) && this.peek().value === 'else') {
      this.advance() // consume 'else'
      this.consume(TokenType.COLON, "Expected ':' after else")
      const elseBranch = this.block()
      ifNode.addChild(elseBranch)
    }
    
    return ifNode
  }
  
  whileStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'while'")
    const condition = this.expression()
    this.consume(TokenType.COLON, "Expected ':' after while condition")
    
    const body = this.block()
    
    const whileNode = new ASTNode(NodeType.WHILE_STMT)
    whileNode.addChild(condition)
    whileNode.addChild(body)
    
    return whileNode
  }
  
  forStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'for'")
    const variable = this.consume(TokenType.IDENTIFIER, "Expected variable name").value
    this.consume(TokenType.KEYWORD, "Expected 'in'")
    const iterable = this.expression()
    this.consume(TokenType.COLON, "Expected ':' after for clause")
    
    const body = this.block()
    
    const forNode = new ASTNode(NodeType.FOR_STMT)
    forNode.addChild(new ASTNode(NodeType.IDENTIFIER, variable))
    forNode.addChild(iterable)
    forNode.addChild(body)
    
    return forNode
  }
  
  returnStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'return'")
    
    let value = null
    if (!this.check(TokenType.NEWLINE) && !this.isAtEnd()) {
      value = this.expression()
    }
    
    const returnNode = new ASTNode(NodeType.RETURN_STMT)
    if (value) {
      returnNode.addChild(value)
    }
    
    return returnNode
  }
  
  printStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'print'")
    this.consume(TokenType.LEFT_PAREN, "Expected '(' after 'print'")
    
    const args = []
    if (!this.check(TokenType.RIGHT_PAREN)) {
      do {
        args.push(this.expression())
      } while (this.match(TokenType.COMMA))
    }
    
    this.consume(TokenType.RIGHT_PAREN, "Expected ')' after print arguments")
    
    const printNode = new ASTNode(NodeType.PRINT_STMT)
    args.forEach(arg => printNode.addChild(arg))
    
    return printNode
  }
  
  passStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'pass'")
    return new ASTNode(NodeType.PASS_STMT)
  }
  
  importStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'import'")
    const moduleName = this.consume(TokenType.IDENTIFIER, "Expected module name").value
    
    const importNode = new ASTNode(NodeType.IMPORT_STMT, moduleName)
    return importNode
  }
  
  fromImportStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'from'")
    const moduleName = this.consume(TokenType.IDENTIFIER, "Expected module name").value
    this.consume(TokenType.KEYWORD, "Expected 'import'")
    
    const imports = []
    do {
      const importName = this.consume(TokenType.IDENTIFIER, "Expected import name").value
      imports.push(importName)
    } while (this.match(TokenType.COMMA))
    
    const fromImportNode = new ASTNode(NodeType.FROM_IMPORT_STMT, moduleName)
    imports.forEach(imp => {
      fromImportNode.addChild(new ASTNode(NodeType.IDENTIFIER, imp))
    })
    
    return fromImportNode
  }
  
  breakStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'break'")
    return new ASTNode(NodeType.BREAK_STMT)
  }
  
  continueStatement() {
    this.consume(TokenType.KEYWORD, "Expected 'continue'")
    return new ASTNode(NodeType.CONTINUE_STMT)
  }
  
  multipleAssignment() {
    const targets = []
    
    // Parse left-hand side (multiple targets)
    do {
      const name = this.consume(TokenType.IDENTIFIER, "Expected variable name").value
      targets.push(new ASTNode(NodeType.IDENTIFIER, name))
    } while (this.match(TokenType.COMMA))
    
    this.consume(TokenType.ASSIGN, "Expected '='")
    const value = this.expression()
    
    const multiAssign = new ASTNode(NodeType.MULTIPLE_ASSIGN)
    targets.forEach(target => multiAssign.addChild(target))
    multiAssign.addChild(value)
    
    return multiAssign
  }
  
  assignment() {
    const name = this.consume(TokenType.IDENTIFIER, "Expected variable name").value
    this.consume(TokenType.ASSIGN, "Expected '='")
    const value = this.expression()
    
    const assignment = new ASTNode(NodeType.ASSIGNMENT)
    assignment.addChild(new ASTNode(NodeType.IDENTIFIER, name))
    assignment.addChild(value)
    
    return assignment
  }
  
  expressionStatement() {
    const expr = this.expression()
    const stmt = new ASTNode(NodeType.EXPRESSION_STMT)
    stmt.addChild(expr)
    return stmt
  }
  
  block() {
    const block = new ASTNode(NodeType.BLOCK)
    
    if (!this.match(TokenType.NEWLINE)) {
      // Single-line block
      const stmt = this.statement()
      if (stmt) {
        block.addChild(stmt)
      }
      return block
    }
    
    // Multi-line block
    if (!this.match(TokenType.INDENT)) {
      throw new Error("Expected indented block")
    }
    
    while (!this.check(TokenType.DEDENT) && !this.isAtEnd()) {
      if (this.match(TokenType.NEWLINE)) {
        continue
      }
      
      const stmt = this.statement()
      if (stmt) {
        block.addChild(stmt)
      }
      
      this.skipNewlines()
    }
    
    if (this.check(TokenType.DEDENT)) {
      this.advance()
    }
    
    return block
  }
  
  expression() {
    return this.logicalOr()
  }
  
  logicalOr() {
    let expr = this.logicalAnd()
    
    while (this.check(TokenType.KEYWORD) && this.peek().value === 'or') {
      const operator = this.advance().value
      const right = this.logicalAnd()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  logicalAnd() {
    let expr = this.equality()
    
    while (this.check(TokenType.KEYWORD) && this.peek().value === 'and') {
      const operator = this.advance().value
      const right = this.equality()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  equality() {
    let expr = this.comparison()
    
    while (this.match(TokenType.EQUALS, TokenType.NOT_EQUALS)) {
      const operator = this.tokens[this.current - 1]
      const right = this.comparison()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  comparison() {
    let expr = this.bitwiseOr()
    
    while (this.match(TokenType.GREATER_THAN, TokenType.GREATER_EQUAL, 
                     TokenType.LESS_THAN, TokenType.LESS_EQUAL)) {
      const operator = this.tokens[this.current - 1]
      const right = this.bitwiseOr()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  bitwiseOr() {
    let expr = this.bitwiseXor()
    
    while (this.match(TokenType.BITWISE_OR)) {
      const operator = this.tokens[this.current - 1]
      const right = this.bitwiseXor()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  bitwiseXor() {
    let expr = this.bitwiseAnd()
    
    while (this.match(TokenType.BITWISE_XOR)) {
      const operator = this.tokens[this.current - 1]
      const right = this.bitwiseAnd()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  bitwiseAnd() {
    let expr = this.shift()
    
    while (this.match(TokenType.BITWISE_AND)) {
      const operator = this.tokens[this.current - 1]
      const right = this.shift()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  shift() {
    let expr = this.term()
    
    while (this.match(TokenType.LEFT_SHIFT, TokenType.RIGHT_SHIFT)) {
      const operator = this.tokens[this.current - 1]
      const right = this.term()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  term() {
    let expr = this.factor()
    
    while (this.match(TokenType.MINUS, TokenType.PLUS)) {
      const operator = this.tokens[this.current - 1]
      const right = this.factor()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  factor() {
    let expr = this.unary()
    
    while (this.match(TokenType.DIVIDE, TokenType.MULTIPLY, TokenType.MODULO)) {
      const operator = this.tokens[this.current - 1]
      const right = this.unary()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, operator.type)
      binOp.addChild(expr)
      binOp.addChild(right)
      expr = binOp
    }
    
    return expr
  }
  
  unary() {
    if (this.match(TokenType.NOT) || 
        this.match(TokenType.MINUS) ||
        (this.check(TokenType.KEYWORD) && this.peek().value === 'not')) {
      const operator = this.tokens[this.current - 1]
      const right = this.unary()
      
      const unaryOp = new ASTNode(NodeType.UNARY_OP, operator.type || operator.value)
      unaryOp.addChild(right)
      return unaryOp
    }
    
    return this.power()
  }
  
  power() {
    let expr = this.call()
    
    if (this.match(TokenType.POWER)) {
      const right = this.unary()
      
      const binOp = new ASTNode(NodeType.BINARY_OP, TokenType.POWER)
      binOp.addChild(expr)
      binOp.addChild(right)
      return binOp
    }
    
    return expr
  }
  
  call() {
    let expr = this.primary()
    
    while (true) {
      if (this.match(TokenType.LEFT_PAREN)) {
        expr = this.finishCall(expr)
      } else if (this.match(TokenType.DOT)) {
        const name = this.consume(TokenType.IDENTIFIER, "Expected property name after '.'").value
        const attrAccess = new ASTNode(NodeType.ATTRIBUTE_ACCESS, name)
        attrAccess.addChild(expr)
        expr = attrAccess
      } else if (this.match(TokenType.LEFT_BRACKET)) {
        const index = this.expression()
        this.consume(TokenType.RIGHT_BRACKET, "Expected ']' after index")
        
        const indexAccess = new ASTNode(NodeType.INDEX_ACCESS)
        indexAccess.addChild(expr)
        indexAccess.addChild(index)
        expr = indexAccess
      } else {
        break
      }
    }
    
    return expr
  }
  
  finishCall(callee) {
    const args = []
    
    if (!this.check(TokenType.RIGHT_PAREN)) {
      do {
        args.push(this.expression())
      } while (this.match(TokenType.COMMA))
    }
    
    this.consume(TokenType.RIGHT_PAREN, "Expected ')' after arguments")
    
    const call = new ASTNode(NodeType.CALL)
    call.addChild(callee)
    args.forEach(arg => {
      const argNode = new ASTNode(NodeType.ARGUMENT)
      argNode.addChild(arg)
      call.addChild(argNode)
    })
    
    return call
  }
  
  primary() {
    if (this.match(TokenType.BOOLEAN)) {
      return new ASTNode(NodeType.BOOLEAN, this.tokens[this.current - 1].value)
    }
    
    if (this.match(TokenType.NONE)) {
      return new ASTNode(NodeType.NONE, null)
    }
    
    if (this.match(TokenType.NUMBER)) {
      return new ASTNode(NodeType.NUMBER, this.tokens[this.current - 1].value)
    }
    
    if (this.match(TokenType.STRING)) {
      return new ASTNode(NodeType.STRING, this.tokens[this.current - 1].value)
    }
    
    if (this.match(TokenType.IDENTIFIER)) {
      return new ASTNode(NodeType.IDENTIFIER, this.tokens[this.current - 1].value)
    }
    
    if (this.match(TokenType.LEFT_PAREN)) {
      const expr = this.expression()
      this.consume(TokenType.RIGHT_PAREN, "Expected ')' after expression")
      return expr
    }
    
    if (this.match(TokenType.LEFT_BRACKET)) {
      return this.listLiteral()
    }
    
    throw new Error(`Unexpected token: ${this.peek().type} at line ${this.peek().line}`)
  }
  
  listLiteral() {
    const list = new ASTNode(NodeType.LIST)
    
    if (!this.check(TokenType.RIGHT_BRACKET)) {
      do {
        list.addChild(this.expression())
      } while (this.match(TokenType.COMMA))
    }
    
    this.consume(TokenType.RIGHT_BRACKET, "Expected ']' after list elements")
    return list
  }
}