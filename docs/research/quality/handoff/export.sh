set -eu
python3 score.py
ffmpeg -v error -y -framerate 24 -i frames/%03d.png -i score.wav -c:v libx264 -threads 4 -preset fast -crf 15 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart Lantern-Handoff.mp4
ffmpeg -v error -xerror -i Lantern-Handoff.mp4 -f null -
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames,avg_frame_rate -of csv Lantern-Handoff.mp4
