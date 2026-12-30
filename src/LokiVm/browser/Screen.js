/**
 * Screen.js
 */

var Screen = function Screen(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(Screen);
Object.defineProperties(Screen.prototype,{
    [Symbol.toStringTag]: {
        value: "Screen",
        configurable:true
    }
})

/**
 * ⚠️ screen.* 是【机器相关】而且会自己漂移的量 ——
 *    换显示器、改系统缩放、甚至只是把窗口拖到另一块屏, 值就变了。
 *    实战里因为快照过期(2560x1440 → 3072x1728)追过半天假差异。
 *    所以这里不写死, 由 profile 注入; 用 tools/verify.js 定期对拍。
 */
lokiVm.memory.screenData = Object.assign({
    width: 1920, height: 1080,
    availWidth: 1920, availHeight: 1080,
    availLeft: 0, availTop: 0,
    colorDepth: 24, pixelDepth: 24
}, lokiVm.memory.screenData || {});

Object.keys(lokiVm.memory.screenData).forEach(function(k){
    Object.defineProperty(Screen.prototype, k, {
        get: function(){ return lokiVm.memory.screenData[k]; },
        enumerable: true, configurable: true
    });
});


var screen = {}

screen.__proto__ = Screen.prototype
screen = lokiVm.proxy(screen)