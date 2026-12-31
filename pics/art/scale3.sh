cd /home/claude/art; mkdir -p out/sc3
for t in 0 5 9 13; do for k in 0 1 2 3 4 5 6 7; do [ -s out/sc3/$t-$k.png ] || python3 scale3.py out/sc3/$t-$k.png tilt=$t L=$k R=$k w=840 h=728 spp=50 s2=1.2 >/dev/null 2>&1; done; done; echo DONE
