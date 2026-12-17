set -eu
python3 sound.py
ffmpeg -v error -y -framerate 24 -i frames/%03d.png -i Rain-Steel.wav -c:v libx264 -preset fast -crf 15 -threads 4 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -metadata title="Moonfall | The Cedar Pass" Moonfall.mp4
ffmpeg -v error -xerror -i Moonfall.mp4 -f null -
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames,avg_frame_rate -of csv Moonfall.mp4
