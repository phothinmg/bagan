function addToHtmlHead(html: string, element: string) {
  // Case-insensitive match on </head>, preserving indentation
  return html.replace(/([ \t]*)(<\/head>)/i, `$1  ${element}\n$1$2`);
}

function addTopOfBody(html: string, element: string) {
  // Matches <body ...> with any attributes and inserts immediately after
  return html.replace(/(<body\b[^>]*>)/i, `$1\n  ${element}`);
}
