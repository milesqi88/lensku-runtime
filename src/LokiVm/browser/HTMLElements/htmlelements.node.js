var fs = require('fs');

function GetCode(){
    var code = "";
    code += fs.readFileSync(`${__dirname}/DOMTokenList.js`) + "\r\n";     //在HTMLLinkElement.relList返回的是一个DOMTokenList对象，所以尽量把它放前面
    code += fs.readFileSync(`${__dirname}/HTMLDivElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLCanvasElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLScriptElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLBodyElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLHeadElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLSpanElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLMediaElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLAnchorElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLLinkElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLCollection.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLMetaElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLFormElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLBaseElement.js`) + "\r\n";
    code += fs.readFileSync(`${__dirname}/HTMLIFrameElement.js`) + "\r\n";   // 之前完全缺失, 见该文件开头说明
    code += fs.readFileSync(`${__dirname}/HTMLElementsEnd.js`) + "\r\n";
    return code;
}

module.exports = {
    GetCode
}
