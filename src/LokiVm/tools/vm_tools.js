/**
 * tools/vm_tools.js —— Runtime helper utilities
 */

// Example: register a custom plugin descriptor after runtime initialization
// lokiVm.AddPlugin({
//   description: "Portable Document Format",
//   filename: "internal-pdf-viewer",
//   name: "PDF Viewer",
//   MimeTypes: [{ description: "Portable Document Format", suffixes: "pdf", type: "application/pdf" }]
// });
lokiVm.AddPlugin = function (data) {
    if (lokiVm.memory.PluginArray.temp == undefined) {
        lokiVm.memory.PluginArray.temp = [];
    }
    lokiVm.memory.PluginArray.temp.push(data);
};
