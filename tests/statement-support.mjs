export function statementNodes(app){
  for(const id of ['statementAccount','statementFrom','statementTo','statementShowDetails','accountStatementContent','accountStatementMessage','accountStatementPrint']){
    app.nodes.set(id,{value:'',innerHTML:'',textContent:'',disabled:false,checked:false,listeners:new Map(),
      addEventListener(name,callback){this.listeners.set(name,callback);}});
  }
}
