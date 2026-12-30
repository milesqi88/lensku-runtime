/**
 * NetworkInformation.js
 */

 var NetworkInformation = function NetworkInformation(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(NetworkInformation);
Object.defineProperties(NetworkInformation.prototype,{
    [Symbol.toStringTag]: {
        value: "NetworkInformation",
        configurable:true
    }
})


NetworkInformation.__proto__ = EventTarget.prototype

NetworkInformation.prototype.downlink = 10;
NetworkInformation.prototype.effectiveType = "4g";
NetworkInformation.prototype.onchange = null;
NetworkInformation.prototype.rtt = 100;
NetworkInformation.prototype.saveData = false;
NetworkInformation.prototype.type = "wifi";

var iNetworkInformation = {}
iNetworkInformation.__proto__ = NetworkInformation.prototype;

iNetworkInformation = lokiVm.proxy(iNetworkInformation);
