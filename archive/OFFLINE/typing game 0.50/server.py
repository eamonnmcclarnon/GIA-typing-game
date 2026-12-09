import http.server
import socketserver
import json
import socket
import time
import urllib.parse

PORT = 8000
scores = {}  # Stores latest stats keyed by student name
class_active = True  # Controls whether students are allowed to play or locked out
reset_students = set()  # Set of student names (lowercase) queued to reset local progress to 0

TEACHER_DASHBOARD_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Teacher Dashboard - Super Typer Adventure</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Fredoka', sans-serif; }
    .score-blur {
      filter: blur(8px);
      user-select: none;
      pointer-events: none;
      transition: filter 0.15s ease, opacity 0.15s ease;
      opacity: 0.25;
    }
    .score-revealed {
      filter: blur(0px) !important;
      opacity: 1 !important;
      user-select: auto;
      pointer-events: auto;
    }
    .btn-peek {
      user-select: none;
      -webkit-user-select: none;
    }
    .btn-peek:active {
      transform: scale(0.95);
    }
  </style>
</head>
<body class="bg-slate-100 min-h-screen p-6">
  <div class="max-w-5xl mx-auto bg-white rounded-3xl shadow-lg border-4 border-sky-300 p-6">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-100 pb-4 mb-6">
      <div>
        <h1 class="text-3xl font-bold text-sky-700">🦊 Live Student WPM Leaderboard</h1>
        <p class="text-slate-500 text-sm">Auto-refreshes every 3 seconds • Share the game URL with your class</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button id="btn-toggle-reveal" onclick="toggleRevealAll()" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer transition-all flex items-center gap-1.5">
          👁️ Reveal All Scores
        </button>
        <button id="btn-lock" onclick="toggleLock()" class="bg-rose-500 hover:bg-rose-600 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer transition-all">
          🛑 End Class (Lock Game)
        </button>
        <button onclick="exportCSV()" class="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer">
          📥 Export CSV
        </button>
        <button onclick="clearScores()" class="bg-slate-500 hover:bg-slate-600 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer">
          🗑️ Clear Class
        </button>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-sky-50 text-sky-900 border-b-2 border-sky-200 text-sm uppercase">
            <th class="p-3 rounded-tl-xl">Rank</th>
            <th class="p-3">Student Name</th>
            <th class="p-3">Avg WPM ⚡</th>
            <th class="p-3">Accuracy 🎯</th>
            <th class="p-3">Stars ⭐</th>
            <th class="p-3">Current Mission</th>
            <th class="p-3">Last Active</th>
            <th class="p-3 rounded-tr-xl text-center">Action</th>
          </tr>
        </thead>
        <tbody id="score-table" class="divide-y divide-slate-100 text-slate-700 font-medium">
          <tr><td colspan="8" class="p-8 text-center text-slate-400">Waiting for students to complete their first sentence...</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <script>
    let latestData = [];
    let pendingRender = false;

    async function fetchScores() {
      try {
        const res = await fetch('/api/scores');
        latestData = await res.json();
        if (activePeekingStudent !== null) {
          // If the teacher is currently holding down mouse to peek, pause re-rendering so the DOM isn't replaced under the cursor!
          pendingRender = true;
          return;
        }
        renderTable(latestData);
      } catch (e) {
        console.error('Failed to fetch scores', e);
      }
    }

    function renderTable(students) {
      const tbody = document.getElementById('score-table');
      if (!students.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-400">Waiting for students to complete their first sentence...</td></tr>';
        return;
      }

      tbody.innerHTML = students.map((s, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
        const secondsAgo = Math.max(0, Math.round((Date.now() / 1000) - s.updatedAt));
        const timeText = secondsAgo < 10 ? 'Just now' : `${secondsAgo}s ago`;
        const studentKey = encodeURIComponent(s.name.toLowerCase());

        return `
          <tr class="hover:bg-slate-50 transition-colors select-none" data-student="${studentKey}"
              onmousedown="if (!event.target.closest('button')) peekStart('${studentKey}')"
              ontouchstart="if (!event.target.closest('button')) peekStart('${studentKey}')">
            <td class="p-3 font-bold text-lg"><span class="score-data score-blur inline-block">${medal}</span></td>
            <td class="p-3 font-bold text-slate-900 text-lg"><span class="score-data score-blur inline-block">${escapeHtml(s.name)}</span></td>
            <td class="p-3"><span class="score-data score-blur inline-block bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-full">${s.wpm} WPM</span></td>
            <td class="p-3"><span class="score-data score-blur inline-block bg-sky-100 text-sky-800 font-bold px-3 py-1 rounded-full">${s.accuracy}%</span></td>
            <td class="p-3 font-bold text-amber-600"><span class="score-data score-blur inline-block">${s.stars} ⭐</span></td>
            <td class="p-3 text-sm"><span class="score-data score-blur inline-block">${escapeHtml(s.mission)}</span></td>
            <td class="p-3 text-xs text-slate-400"><span class="score-data score-blur inline-block">${timeText}</span></td>
            <td class="p-3 text-center">
              <div class="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onmousedown="peekStart('${studentKey}')"
                  ontouchstart="peekStart('${studentKey}')"
                  class="btn-peek bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold px-2.5 py-1.5 rounded-xl text-xs transition-all shadow-sm cursor-pointer select-none border border-sky-300 inline-flex items-center gap-1"
                  title="Click and hold to reveal this row"
                >
                  👁️ Hold
                </button>
                <button
                  type="button"
                  onclick="resetStudent('${encodeURIComponent(s.name)}')"
                  class="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold px-2.5 py-1.5 rounded-xl text-xs transition-all shadow-sm cursor-pointer inline-flex items-center gap-1 border border-rose-200 hover:border-rose-300"
                  title="Remove from dashboard and reset progress to 0"
                >
                  🗑️ Reset
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      applyVisibility();
    }

    let revealAll = false;
    let activePeekingStudent = null;

    function toggleRevealAll() {
      revealAll = !revealAll;
      applyVisibility();
    }

    function peekStart(studentKey) {
      activePeekingStudent = studentKey;
      applyVisibility();
    }

    function peekEnd() {
      if (activePeekingStudent !== null) {
        activePeekingStudent = null;
        applyVisibility();
        if (pendingRender) {
          pendingRender = false;
          renderTable(latestData);
        }
      }
    }

    window.addEventListener('mouseup', peekEnd);
    window.addEventListener('touchend', peekEnd);

    function applyVisibility() {
      const btn = document.getElementById('btn-toggle-reveal');
      if (btn) {
        if (revealAll) {
          btn.className = 'bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer transition-all flex items-center gap-1.5';
          btn.innerHTML = '🙈 Hide All Scores';
        } else {
          btn.className = 'bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer transition-all flex items-center gap-1.5';
          btn.innerHTML = '👁️ Reveal All Scores';
        }
      }

      document.querySelectorAll('#score-table tr[data-student]').forEach(tr => {
        const studentKey = tr.getAttribute('data-student');
        const isRevealed = revealAll || (activePeekingStudent && activePeekingStudent === studentKey);
        const scoreElements = tr.querySelectorAll('.score-data');
        scoreElements.forEach(el => {
          if (isRevealed) {
            el.classList.remove('score-blur');
            el.classList.add('score-revealed');
          } else {
            el.classList.add('score-blur');
            el.classList.remove('score-revealed');
          }
        });

        const peekBtn = tr.querySelector('.btn-peek');
        if (peekBtn) {
          if (isRevealed && !revealAll) {
            peekBtn.className = 'btn-peek bg-amber-400 text-slate-900 font-bold px-2.5 py-1.5 rounded-xl text-xs transition-all shadow-sm cursor-pointer select-none border border-amber-500 inline-flex items-center gap-1 scale-95';
            peekBtn.innerHTML = '👁️ Peeking...';
          } else {
            peekBtn.className = 'btn-peek bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold px-2.5 py-1.5 rounded-xl text-xs transition-all shadow-sm cursor-pointer select-none border border-sky-300 inline-flex items-center gap-1';
            peekBtn.innerHTML = '👁️ Hold';
          }
        }
      });
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    }

    function exportCSV() {
      if (!latestData.length) return;
      const rows = [['Name', 'WPM', 'Accuracy (%)', 'Stars', 'Mission']];
      latestData.forEach(s => rows.push([`"${s.name}"`, s.wpm, s.accuracy, s.stars, `"${s.mission}"`]));
      const csv = rows.map(r => r.join(',')).join('\\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `typing-scores-${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
    }

    async function clearScores() {
      if (!confirm('Clear all student scores from the board?')) return;
      await fetch('/api/clear', { method: 'POST' });
      fetchScores();
    }

    async function resetStudent(encodedName) {
      const name = decodeURIComponent(encodedName);
      if (!confirm(`Are you sure you want to remove "${name}" from the dashboard and reset their progress to 0?`)) return;
      try {
        await fetch('/api/reset-student', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name })
        });
        fetchScores();
      } catch (e) {
        console.error('Failed to reset student', e);
      }
    }

    let classActive = true;

    async function toggleLock() {
      try {
        const res = await fetch('/api/toggle-lock', { method: 'POST' });
        const data = await res.json();
        classActive = data.classActive;
        renderLockButton();
      } catch (e) {
        console.error('Failed to toggle lock', e);
      }
    }

    function renderLockButton() {
      const btn = document.getElementById('btn-lock');
      if (!btn) return;
      if (classActive) {
        btn.className = 'bg-rose-500 hover:bg-rose-600 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer transition-all';
        btn.innerHTML = '🛑 End Class (Lock Game)';
      } else {
        btn.className = 'bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-4 py-2 rounded-2xl shadow cursor-pointer transition-all animate-pulse';
        btn.innerHTML = '▶️ Resume Class (Unlock Game)';
      }
    }

    async function checkLockStatus() {
      try {
        const res = await fetch('/api/heartbeat');
        const data = await res.json();
        if (data.classActive !== classActive) {
          classActive = data.classActive;
          renderLockButton();
        }
      } catch (e) {}
    }

    fetchScores();
    checkLockStatus();
    setInterval(() => {
      fetchScores();
      checkLockStatus();
    }, 3000);
  </script>
</body>
</html>
"""

class ClassroomHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        if path == '/' or path == '/index.html':
            import os
            if os.path.exists('super_typer_adventure0.5.html'):
                self.path = '/super_typer_adventure0.5.html'
            elif os.path.exists('super_typer_adventure0.4.html'):
                self.path = '/super_typer_adventure0.4.html'
            else:
                self.path = '/super_typer_adventure0.3.html'
            return super().do_GET()
        elif path == '/super_typer_adventure0_4.html':
            self.path = '/super_typer_adventure0.4.html'
            return super().do_GET()
        elif path == '/teacher':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(TEACHER_DASHBOARD_HTML.encode('utf-8'))
        elif path == '/api/scores':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            sorted_scores = sorted(scores.values(), key=lambda x: (x['wpm'], x['accuracy']), reverse=True)
            self.wfile.write(json.dumps(sorted_scores).encode('utf-8'))
        elif path == '/api/heartbeat':
            student_name = query.get('name', [''])[0].strip().lower()
            needs_reset = False
            if student_name and student_name in reset_students:
                needs_reset = True
                reset_students.discard(student_name)
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
            self.end_headers()
            self.wfile.write(json.dumps({
                'status': 'online',
                'classActive': class_active,
                'reset': needs_reset
            }).encode('utf-8'))
        else:
            return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == '/api/score':
            length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(length).decode('utf-8')
            data = json.loads(body)
            name = data.get('name', '').strip()
            needs_reset = False
            if name:
                key = name.lower()
                if key in reset_students:
                    needs_reset = True
                    reset_students.discard(key)
                else:
                    scores[key] = {
                        'name': name,
                        'wpm': int(data.get('wpm', 0)),
                        'accuracy': int(data.get('accuracy', 100)),
                        'stars': int(data.get('stars', 0)),
                        'mission': data.get('mission', ''),
                        'updatedAt': time.time()
                    }
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'ok': True, 'reset': needs_reset}).encode('utf-8'))
        elif path == '/api/reset-student':
            length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(length).decode('utf-8')
            data = json.loads(body)
            name = data.get('name', '').strip()
            if name:
                key = name.lower()
                scores.pop(key, None)
                reset_students.add(key)
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"ok":true}')
        elif path == '/api/clear':
            scores.clear()
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'{"ok":true}')
        elif path == '/api/toggle-lock':
            global class_active
            class_active = not class_active
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'ok': True, 'classActive': class_active}).encode('utf-8'))

    def log_message(self, format, *args):
        pass  # Keep terminal clean

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = '127.0.0.1'
    finally:
        s.close()
    return ip

if __name__ == '__main__':
    local_ip = get_local_ip()
    with socketserver.ThreadingTCPServer(("", PORT), ClassroomHandler) as httpd:
        print("=" * 55)
        print(f"🚀 Super Typer Classroom Server Running!")
        print(f"👩‍🏫 Teacher Dashboard : http://localhost:{PORT}/teacher")
        print(f"🎒 Student Game URL  : http://{local_ip}:{PORT}")
        print("=" * 55)
        httpd.serve_forever()