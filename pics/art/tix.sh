cd /home/claude/art; mkdir -p out/tix; X="w=640 h=537 spp=${1:-24} s2=.6 key=1.4 top=.25"
r(){ python3 tix.py out/tix/$1.png $X "${@:2}" 2>&1 | grep -iE "error" ; }
r wheel what=wheel tz=1.9 cz=2.6 lens=85 cx=-3; r eid what=eid tz=1.45 cz=3.6 lens=85; r car what=car tz=.78 cz=2.3 cx=-4.6 lens=116; r food what=food tz=1.0 cz=5 lens=90; r shop what=shop tz=1.1 cz=3.4 lens=110; r study what=study tz=.8 cz=4.6 cx=-3 lens=110; r wing what=wing tz=.8 cz=3.4 lens=85; r cloud what=cloud tz=.6 cz=1.5 lens=62; r gift what=gift tz=.95 cz=3.6 lens=105
