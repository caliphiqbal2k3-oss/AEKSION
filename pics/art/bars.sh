cd /home/claude/art; mkdir -p out/bars
G="mode=glass s2=.03 top=1.0 w=760 h=360 spp=64"; P="mode=pile lens=70 tz=.8 s2=1.5 w=760 h=520 spp=56"
python3 bar.py out/bars/e.png $G lev=0; python3 bar.py out/bars/bar.png mode=bar s2=1.6 w=1100 h=520 spp=90
for l in 05 10 15 20 25 30 35 40 45 50 55 60 65 70 75 80 85 90 95; do python3 bar.py out/bars/g$l.png $G lev=.$l; python3 bar.py out/bars/s$l.png $G lev=.$l met=silver; done
for n in 1 2 3 4 5 6 7 8 9 10; do python3 bar.py out/bars/p$n.png $P n=$n; python3 bar.py out/bars/q$n.png $P n=$n sil=1; done
echo DONE
