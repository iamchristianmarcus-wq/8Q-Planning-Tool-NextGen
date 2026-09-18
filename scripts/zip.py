import os
import zipfile

output_files = ['startup-operating-tool.zip', 'public/startup-operating-tool.zip']
exclude_dirs = {'node_modules', '.git', 'dist', '.next', '__pycache__', '.vite'}
exclude_files = {'startup-operating-tool.zip'}

for out_path in output_files:
    os.makedirs(os.path.dirname(out_path) if os.path.dirname(out_path) else '.', exist_ok=True)
    with zipfile.ZipFile(out_path, 'w', zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk('.'):
            dirs[:] = [d for d in dirs if d not in exclude_dirs and not d.startswith('.')]
            for f in files:
                if f in exclude_files or f.endswith('.zip'):
                    continue
                if f.startswith('.') and f not in ['.env.example', '.gitignore']:
                    continue
                file_path = os.path.join(root, f)
                arc_name = os.path.relpath(file_path, '.')
                zf.write(file_path, arc_name)

print("Created startup-operating-tool.zip successfully.")
