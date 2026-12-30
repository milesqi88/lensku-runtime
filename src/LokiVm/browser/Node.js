/**
 *  Node.js
 */


var Node = function Node(){
    throw new TypeError('Illegal constructor')
}; lokiVm.safefunction(Node)

Object.defineProperties(Node.prototype,{
    [Symbol.toStringTag]: {
        value: "Node",
        configurable:true
    }
})

Node.prototype.parentNode = {
        removeChild:function removeChild (){
        }
    }


/**
 * ★ appendChild / removeChild / insertBefore 【必须返回那个子节点】。
 *   规范: Node.appendChild(node) 返回 node; removeChild(node) 返回 node。
 *   之前这里什么都不返回 → 调用方拿到 undefined。指纹脚本常写
 *      var el = document.body.appendChild(document.createElement("iframe"));
 *   或者 removeChild(appendChild(x)), 拿到 undefined 后续就全错
 *   (例如链式调用 removeChild(appendChild(x)) 依赖正确的子节点返回值)。
 *
 *   同时维护 lokiVm.memory.appendedNodes —— iframe.contentWindow 在插入文档前
 *   必须是 null, 插入后才是 Window, 靠这个列表判定。
 */
Node.prototype.appendChild = function appendChild(aChild){
    lokiVm.memory.child.push(aChild);
    if (aChild && lokiVm.memory.appendedNodes.indexOf(aChild) < 0) {
        lokiVm.memory.appendedNodes.push(aChild);
    }
    return aChild;
};lokiVm.safefunction(Node.prototype.appendChild);

Node.prototype.removeChild = function removeChild(child){
    var i = lokiVm.memory.child.indexOf(child);
    if (i >= 0) lokiVm.memory.child.splice(i, 1); else lokiVm.memory.child.pop();
    var j = lokiVm.memory.appendedNodes.indexOf(child);
    if (j >= 0) lokiVm.memory.appendedNodes.splice(j, 1);
    return child;
};lokiVm.safefunction(Node.prototype.removeChild);

Node.prototype.insertBefore = function insertBefore(newNode, referenceNode){
    lokiVm.memory.child.push(newNode);
    if (newNode && lokiVm.memory.appendedNodes.indexOf(newNode) < 0) {
        lokiVm.memory.appendedNodes.push(newNode);
    }
    return newNode;
};lokiVm.safefunction(Node.prototype.insertBefore);

Node.prototype.contains = function contains(other){
    return lokiVm.memory.appendedNodes.indexOf(other) >= 0;
};lokiVm.safefunction(Node.prototype.contains);

// Node.prototype.childNodes = function childNodes(child){
//     // lokiVm.memory.child.pop();
//     return lokiVm.memory.child;
// };lokiVm.safefunction(Node.prototype.childNodes);
Node.prototype.childNodes = lokiVm.memory.child;

Node.prototype.__proto__ = EventTarget.prototype;
