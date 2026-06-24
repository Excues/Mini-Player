from http.server import SimpleHTTPRequestHandler, HTTPServer
import os

PORT = 8000

os.chdir("public")

server = HTTPServer(("localhost", PORT), SimpleHTTPRequestHandler)

print(f"Mini player running at http://localhost:{PORT}")
server.serve_forever()
