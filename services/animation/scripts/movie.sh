set -euo pipefail
mkdir -p outputs
one(){
 node scripts/render.cjs "$1" "$2" "$3" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s "${2}x$(($2*9/16))" -r "$3" -i - -c:v libx264 -preset veryfast -threads 3 -crf 18 -pix_fmt yuv420p outputs/"$1".mp4
}
if [ "${1:-}" = tests ];then
 for s in ${SCENES:-A C D E G A2 E2};do one "$s" 640 12; done
 exit
fi
python3 scripts/audio.py
one B 1280 24 & a=$!
one F 1280 24 & b=$!
wait $a
wait $b
printf 'file B.mp4\nfile F.mp4\n' > outputs/list.txt
ffmpeg -v error -y -f concat -safe 0 -i outputs/list.txt -i proof-of-concept/mix.wav -c:v copy -c:a aac -b:a 128k -movflags +faststart outputs/assembling.mp4
python3 scripts/probe.py outputs/assembling.mp4
mv outputs/assembling.mp4 outputs/Borrowed-Light.mp4
