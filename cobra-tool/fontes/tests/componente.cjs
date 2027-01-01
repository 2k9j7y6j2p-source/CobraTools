// Os módulos vêm embutidos no script distribuído. Testa o mesmo conteúdo do produto.
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../copiador-de-quarto.user.js'),'utf8');
exports.modulo=funcao=>{
 const ini=src.indexOf('function '+funcao+'('),fim=src.indexOf(')();',ini);
 if(ini<0||fim<=ini)throw Error('Não achei '+funcao);
 const codigo=src.slice(ini,fim);
 return {codigo,api:Function("'use strict';return ("+codigo+")()")()};
};
