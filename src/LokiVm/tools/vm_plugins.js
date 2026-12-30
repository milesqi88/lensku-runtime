/**
 * tools/vm_print.sj
 */

lokiVm.AddPlugin(
    { 
        description: "Portable Document Format", 
        filename: "internal-pdf-viewer", 
        name: "PDF Viewer", 
        MimeTypes: [
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "application/pdf"
            }, 
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "text/pdf" 
            }
        ]
    }
);

lokiVm.AddPlugin(
    { 
        description: "Portable Document Format", 
        filename: "internal-pdf-viewer", 
        name: "Chrome PDF Viewer", 
        MimeTypes: [
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "application/pdf"
            }, 
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "text/pdf" 
            }
        ]
    }
);

lokiVm.AddPlugin(
    { 
        description: "Portable Document Format", 
        filename: "internal-pdf-viewer", 
        name: "Microsoft Edge PDF Viewer", 
        MimeTypes: [
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "application/pdf"
            }, 
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "text/pdf" 
            }
        ]
    }
);
lokiVm.AddPlugin(
    { 
        description: "Portable Document Format", 
        filename: "internal-pdf-viewer", 
        name: "WebKit built-in PDF", 
        MimeTypes: [
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "application/pdf"
            }, 
            { 
                description: "Portable Document Format", 
                suffixes: "pdf", 
                type: "text/pdf" 
            }
        ]
    }
);
