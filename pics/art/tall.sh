cd /home/claude/art; mkdir -p out/b3; rm -f out/b3/*
G="mode=tall w=345 h=750 spp=40 cz=2.7 tz=1.5 lens=122 s2=.05 top=.7 front=.3 key=1.2 edge=.4"
python3 bar.py out/b3/e.png $G lev=0; for l in 05 10 15 20 25 30 35 40 45 50 55 60 65 70 75 80 85 90 95; do python3 bar.py out/b3/g$l.png $G lev=.$l; python3 bar.py out/b3/s$l.png $G lev=.$l met=silver; done; echo DONE
