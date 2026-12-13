import uvicorn
import ssl

def create_ssl_context(config, default_ssl_context_factory):
    context = default_ssl_context_factory()
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    print("Minimum TLS version:", context.minimum_version.name)
    return context

if __name__ == "__main__":
    config = uvicorn.Config(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        ssl_certfile="certs/cert.pem",
        ssl_keyfile="certs/key.pem",
        ssl_context_factory=create_ssl_context
    )
    server = uvicorn.Server(config)
    server.run()
