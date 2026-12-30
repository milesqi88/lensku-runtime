/**
 * OfflineAudioContext.js
 */

var OfflineAudioContext = function OfflineAudioContext(){
    this.createOscillator = createOscillator;
    this.createDynamicsCompressor = createDynamicsCompressor;
    this.destination = destination;
    this.startRendering = startRendering;
    this.currentTime = 0;
    this.oncomplete = oncomplete;
};lokiVm.safefunction(OfflineAudioContext);
Object.defineProperties(OfflineAudioContext.prototype,{
    [Symbol.toStringTag]: {
        value: "OfflineAudioContext",
        configurable:true
    }
});

function oncomplete(){}

function createOscillator(){
    return oscillatorNode;
}lokiVm.safefunction(createOscillator);

function createDynamicsCompressor(){
    return dynamicsCompressorNode;
}lokiVm.safefunction(createDynamicsCompressor);

function destination(){}lokiVm.safefunction(destination);

function startRendering(){
    return Promise.resolve(audioBuffer);
}lokiVm.safefunction(startRendering);

OfflineAudioContext = lokiVm.proxy(OfflineAudioContext);


var OscillatorNode = function OscillatorNode(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(OscillatorNode);
Object.defineProperties(OscillatorNode.prototype,{
    [Symbol.toStringTag]: {
        value: "OscillatorNode",
        configurable:true
    }
});

var oscillatorNode = {};
oscillatorNode.start = function start(){};
oscillatorNode.stop = function stop(){};
oscillatorNode.frequency = {
    setValueAtTime: function setValueAtTime(par1, par2){}
};
oscillatorNode.connect = function connect(){};
oscillatorNode.disconnect = function disconnect(){};
oscillatorNode.__proto__ = OscillatorNode.prototype;

var DynamicsCompressorNode = function DynamicsCompressorNode(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(DynamicsCompressorNode);
Object.defineProperties(DynamicsCompressorNode.prototype,{
    [Symbol.toStringTag]: {
        value: "DynamicsCompressorNode",
        configurable:true
    }
});

var dynamicsCompressorNode = {};
dynamicsCompressorNode.connect = function connect(){};
dynamicsCompressorNode.disconnect = function disconnect(){};
dynamicsCompressorNode.__proto__ = DynamicsCompressorNode.prototype;

var AudioBuffer = function AudioBuffer(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(AudioBuffer);
Object.defineProperties(AudioBuffer.prototype,{
    [Symbol.toStringTag]: {
        value: "AudioBuffer",
        configurable:true
    }
});

AudioBuffer.prototype.getChannelData = function getChannelData(channel){
    if (lokiVm.memory.audioChannelData) {
        return new Float32Array(lokiVm.memory.audioChannelData);
    }
    return new Float32Array(lokiVm.memory.audioChannelLength || 4500);
};lokiVm.safefunction(AudioBuffer.prototype.getChannelData);

var audioBuffer = {};
audioBuffer.__proto__ = AudioBuffer.prototype;


var OfflineAudioCompletionEvent = function OfflineAudioCompletionEvent(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(OfflineAudioCompletionEvent);
Object.defineProperties(OfflineAudioCompletionEvent.prototype,{
    [Symbol.toStringTag]: {
        value: "OfflineAudioCompletionEvent",
        configurable:true
    }
});

OfflineAudioCompletionEvent.prototype.__proto__ = EventTarget.prototype;
OfflineAudioCompletionEvent.prototype.renderedBuffer = audioBuffer;

var offlineAudioCompletionEvent = {};
offlineAudioCompletionEvent.__proto__ = OfflineAudioCompletionEvent.prototype;
