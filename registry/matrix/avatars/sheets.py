"""Pack transparent Blender frames. Usage: python sheets.py /tmp/avatars /path/to/avatars"""
from ast import parse, literal_eval, Assign, Name
from pathlib import Path
from PIL import Image,ImageFilter
import sys
import math

def cast_ids():
    source = parse(Path(__file__).with_name('figurines.py').read_text())
    for stmt in source.body:
        if isinstance(stmt,Assign) and isinstance(stmt.targets[0],Name) and stmt.targets[0].id=='CAST':
            return list(literal_eval(stmt.value))
    raise RuntimeError('Missing cast')

def reduce_noise(img):
    # A tiny color-only filter keeps the original alpha silhouette intact.
    rgb=img.convert('RGB').filter(ImageFilter.MedianFilter(3))
    return Image.merge('RGBA',(*Image.blend(img.convert('RGB'),rgb,.42).split(),img.getchannel('A')))

def main():
    directory, out = map(Path,sys.argv[1:3])
    keys = cast_ids()
    cols, rows = 8, math.ceil(len(keys)/8)
    portrait=(88,88); figure=(135,183)
    portraits=Image.new('RGBA',(cols*portrait[0],rows*portrait[1]));figures=Image.new('RGBA',(cols*figure[0],rows*figure[1]))
    for i, key in enumerate(keys):
        frames=[]
        for frame in range(8):
            img=reduce_noise(Image.open(directory/f'{key}-{frame}.png').convert('RGBA'))
            character=img.crop((6,0,180,236)).resize(figure,Image.Resampling.LANCZOS)
            frames.append(character)
            if frame==0:
                face=img.crop((24,0,166,142)).resize(portrait,Image.Resampling.LANCZOS)
                portraits.paste(face,(i%cols*portrait[0],i//cols*portrait[1]))
                figures.paste(character,(i%cols*figure[0],i//cols*figure[1]))
        frames[0].save(out/(key+'.webp'),format='WEBP',save_all=True,append_images=frames[1:],duration=[3700+(i%6)*180,105,95,115,130,100,105,105],loop=0,quality=79,method=4)
    for img,name in [(portraits,'portraits'),(figures,'figures')]:img.save(out/(name+'.webp'),format='WEBP',quality=84,method=6)
if __name__=='__main__':main()
