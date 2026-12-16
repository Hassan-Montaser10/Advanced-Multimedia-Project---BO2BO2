from __future__ import annotations

import json
import mimetypes
import os
import shutil
import subprocess
import sys
import threading
import uuid
from email.parser import BytesParser
from email.policy import default
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

from analyzer import OUTPUTS_DIR, analyze_eye_bytes, get_reference_payload

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
CAMERA_SCRIPT = Path(__file__).resolve().parent / "camera.py"
CAPTURED_DIR = OUTPUTS_DIR / "Captured"
_CAMERA_LOCK = threading.Lock()


def parse_multipart_image(content_type: str, body: bytes) -> tuple[str | None, bytes | None]:
    if not content_type or "multipart/form-data" not in content_type.lower():
        return None, None

    raw_message = (
        f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("utf-8") + body
    )
    msg = BytesParser(policy=default).parsebytes(raw_message)
    if not msg.is_multipart():
        return None, None

    for part in msg.iter_parts():
        disp = part.get_content_disposition()
        name = part.get_param("name", header="content-disposition")
        if disp == "form-data" and name == "image":
            filename = part.get_filename() or "upload.jpg"
            payload = part.get_payload(decode=True)
            return filename, payload

    return None, None


class BuobuoHandler(BaseHTTPRequestHandler):

    server_version = "BuobuoBackend/1.0"

    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _send_file(self, file_path: Path) -> None:
        data = file_path.read_bytes()
        mime, _ = mimetypes.guess_type(str(file_path))
        self.send_response(HTTPStatus.OK)
        self._send_cors_headers()
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path

        if path == "/api/v1/health":
            self._send_json(HTTPStatus.OK, {"status": "ok"})
            return

        if path == "/api/v1/reference":
            try:
                self._send_json(HTTPStatus.OK, get_reference_payload())
            except Exception as exc:  # noqa: BLE001
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(exc)})
            return

        prefix = "/api/v1/outputs/"
        if path.startswith(prefix):
            rel = unquote(path[len(prefix):]).lstrip("/")
            base = OUTPUTS_DIR.resolve()
            target = (base / rel).resolve()
            if not target.is_relative_to(base) or not target.is_file():
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Output file not found."})
                return
            self._send_file(target)
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found."})

    def _handle_camera_capture(self) -> None:
        if not CAMERA_SCRIPT.is_file():
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "camera.py not found."})
            return

        if not _CAMERA_LOCK.acquire(blocking=False):
            self._send_json(HTTPStatus.CONFLICT, {"error": "Camera session is already open."})
            return

        try:
            CAPTURED_DIR.mkdir(parents=True, exist_ok=True)
            temp_output = CAPTURED_DIR / "captured_eye.jpg"
            if temp_output.exists():
                temp_output.unlink()

            proc = subprocess.run(
                [sys.executable, str(CAMERA_SCRIPT)],
                cwd=str(CAPTURED_DIR),
                capture_output=True,
                text=True,
                check=False,
            )

            if temp_output.is_file():
                final_name = f"captured_eye_{uuid.uuid4().hex[:10]}.jpg"
                final_path = CAPTURED_DIR / final_name
                shutil.move(str(temp_output), str(final_path))
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "cancelled": False,
                        "filename": final_name,
                        "imageUrl": f"/api/v1/outputs/Captured/{final_name}",
                    },
                )
                return

            output_text = f"{proc.stdout}\n{proc.stderr}"
            if "Cannot open the camera" in output_text:
                self._send_json(HTTPStatus.SERVICE_UNAVAILABLE, {"error": "Cannot open the camera."})
                return

            self._send_json(HTTPStatus.OK, {"cancelled": True})
        except Exception as exc:  # noqa: BLE001
            self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(exc)})
        finally:
            _CAMERA_LOCK.release()

    def do_POST(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        if path == "/api/v1/camera/capture":
            self._handle_camera_capture()
            return

        if path != "/api/v1/analyze":
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found."})
            return

        content_length = int(self.headers.get("Content-Length", "0") or 0)
        if content_length <= 0:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Empty request body."})
            return
        if content_length > MAX_UPLOAD_BYTES + 65536:
            self._send_json(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, {"error": "File exceeds maximum size limit."})
            return

        body = self.rfile.read(content_length)
        content_type = self.headers.get("Content-Type", "")
        _, image_bytes = parse_multipart_image(content_type, body)
        if not image_bytes:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Missing 'image' file in multipart form-data."})
            return
        if len(image_bytes) > MAX_UPLOAD_BYTES:
            self._send_json(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, {"error": "Image size exceeds 10 MB."})
            return

        try:
            result = analyze_eye_bytes(image_bytes, save_chart=True)
            self._send_json(HTTPStatus.OK, result)
        except ValueError as exc:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
        except Exception as exc:  # noqa: BLE001
            self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(exc)})


def run_server(host: str | None = None, port: int | None = None) -> None:
    bind_host = host or os.environ.get("BUOBUO_HOST", "127.0.0.1")
    bind_port = port or int(os.environ.get("BUOBUO_PORT", "8000"))
    server = ThreadingHTTPServer((bind_host, bind_port), BuobuoHandler)
    print(f"Buobuo Backend API listening on http://{bind_host}:{bind_port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Buobuo Backend API...")
    finally:
        server.server_close()


if __name__ == "__main__":
    run_server()
