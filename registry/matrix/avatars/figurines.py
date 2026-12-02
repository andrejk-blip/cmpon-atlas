"""Generate the matrix's orthographic character portraits with Blender 4.x.
blender -b -t 4 --python figurines.py -- frames /tmp/avatars [role-id ...]
blender -b --python figurines.py -- model /tmp/r368.glb r368
Bodies, heads and arms have separate named pivots for use in the component city.
"""
import bpy
import math
import sys
import os
from mathutils import Vector

# role, complexion, hair, hairstyle, facial features, coat, trim, outfit, accessory, carried object
CAST = {
 'r356': ('honey','silver','sweep','moustache','navy','gold','suit','glasses','folio'),
 'r357': ('peach','auburn','bob','freckles','teal','honey','cardigan','round','book'),
 'r358': ('tan','black','coils','beard','plum','mint','zip','none','calendar'),
 'r359': ('warm','brown','quiff','none','blue','mint','hoodie','headset','tablet'),
 'r360': ('peach','black','crop','beard','slate','amber','zip','rect','laptop'),
 'r361': ('deep','black','bun','none','mustard','cream','cardigan','round','notebook'),
 'r362': ('warm','silver','bob','none','berry','cream','suit','none','calendar'),
 'r363': ('honey','black','fringe','none','turquoise','apricot','hoodie','rect','tablet'),
 'r364': ('peach','chestnut','crop','freckles','forest','amber','field','cap','map'),
 'r365': ('deep','black','coils','none','saffron','navy','field','beanie','check'),
 'r366': ('warm','brown','fringe','none','blue','honey','field','weather','mic'),
 'r367': ('honey','auburn','braid','freckles','teal','amber','field','cap','pin'),
 'r368': ('tan','chestnut','coils','none','coral','cream','knit','none','phone'),
 'r369': ('warm','brown','sweep','moustache','blue','plum','suit','none','folio'),
 'r370': ('deep','black','bun','none','plum','mint','suit','rect','shield'),
 'r371': ('peach','auburn','crop','beard','forest','amber','hoodie','headset','wrench'),
 'r372': ('honey','silver','sweep','beard','moss','cream','cardigan','round','lens'),
 's1': ('warm','chestnut','quiff','none','navy','mint','field','rect','key'),
 's2': ('tan','black','fringe','none','coral','navy','field','beanie','toolbox'),
 's3': ('deep','silver','coils','none','turquoise','cream','cardigan','round','lens'),
 's4': ('peach','silver','bob','none','plum','gold','suit','rect','check'),
 'pub': ('honey','auburn','bun','freckles','berry','mint','cardigan','none','horn'),
 'qa': ('tan','black','bob','none','forest','cream','zip','round','check'),
 'system': ('warm','slate','crop','none','teal','gold','robot','none','none'),
 'users': ('warm','brown','braid','freckles','lilac','mustard','knit','round','badge'),
 'legacy-2': ('deep','black','sweep','moustache','moss','gold','suit','none','calendar'),
 'legacy-3': ('tan','black','quiff','none','teal','cream','zip','rect','wrench'),
 'legacy-4': ('honey','silver','crop','beard','slate','mint','zip','headset','key'),
 'legacy-6': ('peach','auburn','bun','freckles','coral','gold','suit','none','folio'),
 'legacy-7': ('deep','black','coils','beard','blue','mint','hoodie','headset','toolbox'),
 'legacy-8': ('honey','chestnut','sweep','moustache','moss','cream','field','weather','check'),
 'legacy-13': ('tan','black','braid','none','navy','amber','zip','none','shield'),
 'legacy-14': ('peach','chestnut','fringe','none','plum','mint','hoodie','beanie','laptop'),
}
ALIASES = {'legacy-1':'r357','legacy-5':'r361','legacy-9':'r365','legacy-10':'r367','legacy-11':'r366','legacy-12':'r369'}
TINT={'peach':'#f1b08a','honey':'#c88753','warm':'#dda174','deep':'#84563e','tan':'#b57856',
      'auburn':'#934529','chestnut':'#644237','brown':'#563b31','black':'#352c31','silver':'#b6b7b3','cream':'#f6ead1','navy':'#233d60',
      'slate':'#44506a','blue':'#426cad','plum':'#65436d','teal':'#16847f','turquoise':'#45999d','mustard':'#c59836','saffron':'#e0a046','forest':'#447557',
      'berry':'#a14b68','coral':'#ce7358','lilac':'#a17dac','moss':'#737f50','mint':'#a8cdb8','apricot':'#f0aa76',
      'amber':'#e39e46','gold':'#d6a64c','dark':'#293342','pupil':'#2e242a','white':'#fff4df','lip':'#945045','sole':'#462f30'}
def mat(c):
    if not c.startswith('#'): c=TINT[c]
    m=bpy.data.materials.get(c)
    if m:return m
    m=bpy.data.materials.new(c);m.diffuse_color=tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in [1,3,5])+(1,)
    m.use_nodes=True;s=m.node_tree.nodes.get('Principled BSDF');s.inputs['Base Color'].default_value=m.diffuse_color;s.inputs['Roughness'].default_value=.59
    return m
def empty(name,loc,parent=None):
    ob=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(ob);ob.parent=parent;ob.location=loc
    return ob
def finish(ob,name,loc,col,parent,rot=None):
    ob.name=name;ob.parent=parent;ob.location=loc
    if rot:ob.rotation_euler=rot
    ob.data.materials.append(mat(col))
    return ob
# Shared smooth spherical mesh avoids duplicating topology for each bead and limb.
def ell(name,pos,scale,col,parent,rot=None):
    key='_ell_'+col
    mesh=bpy.data.meshes.get(key)
    if mesh is None:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14)
        ob=bpy.context.object;mesh=ob.data;mesh.name=key
        for p in mesh.polygons:p.use_smooth=True
        ob.name=name;mesh.materials.append(mat(col))
    else:
        ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    ob.parent=parent;ob.location=pos;ob.scale=scale
    if rot:ob.rotation_euler=rot
    return ob
def box(name,pos,size,col,parent,r=.04,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob=bpy.context.object
    for v in ob.data.vertices:
        for i in range(3):v.co[i]*=size[i]
    if r:
        m=ob.modifiers.new('Soft tooling','BEVEL');m.width=min(r,*[s*.43 for s in size]);m.segments=4
        m=ob.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return finish(ob,name,pos,col,parent,rot)
def rod(name,a,b,w,col,parent):
    a=Vector(a);b=Vector(b);delta=b-a
    ob=ell(name,(a+b)*.5,(w,w,delta.length*.5+w*.35),col,parent)
    ob.rotation_euler=delta.to_track_quat('Z','Y').to_euler()
    return ob
def arc(name,pts,w,col,parent,closed=False):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=6;cu.bevel_depth=w;cu.bevel_resolution=3
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for bp,pt in zip(sp.bezier_points,pts):
        bp.co=pt;bp.handle_left_type=bp.handle_right_type='AUTO'
    sp.use_cyclic_u=closed
    ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.parent=parent;cu.materials.append(mat(col));return ob
def oval(name,cx,y,cz,w,h,width,col,parent):
    arc(name,[(cx+w*math.cos(t*math.pi/4),y,cz+h*math.sin(t*math.pi/4)) for t in range(8)],width,col,parent,True)
def outfit(root,typ,coat,accent,skin):
    for x in [-.21,.21]:
        box('shoe',(x,-.06,.14),(.32,.44,.22),'dark',root,.09)
        box('sole',(x,-.08,.055),(.32,.43,.075),'sole',root,.025)
        ell('trousers',(x,.015,.42),(.136,.17,.33),'navy' if coat!='navy' else 'slate',root)
    ell('body',(0,.015,1.02),(.434,.282,.515),coat,root)
    ell('neck',(0,-.013,1.54),(.16,.16,.19),skin,root)
    if typ=='suit':
        ell('shirt',(0,-.24,1.24),(.15,.047,.23),'cream',root)
        box('tie',(0,-.3,1.21),(.075,.035,.23),accent,root,.022)
        for side in (-1,1):
            rod('lapel',(side*.21,-.205,1.41),(side*.09,-.281,1.14),.054,coat,root)
        for z in [1.01,.88]:ell('button',(0,-.27,z),(.026,.017,.026),'gold',root)
        box('pocket square',(-.25,-.216,1.23),(.12,.027,.044),accent,root,.012)
    elif typ=='field':
        box('zip',(0,-.264,1.10),(.028,.026,.64),accent,root,.01)
        for x in (-.215,.215):
            box('pocket',(x,-.238,1.10),(.16,.058,.14),coat,root,.028)
            box('reflective tape',(x,-.25,1.23),(.19,.035,.05),'cream',root,.008)
        ell('collar',(0,-.02,1.46),(.235,.191,.08),accent,root)
    elif typ=='hoodie':
        ell('hood',(0,.10,1.42),(.29,.194,.164),accent,root)
        for x in [-.11,.11]:rod('drawstring',(x,-.215,1.39),(x*1.17,-.265,1.21),.014,'cream',root)
        box('kangaroo pocket',(0,-.265,.98),(.25,.04,.12),coat,root,.025)
    elif typ=='cardigan':
        for side in (-1,1):rod('ribbed collar',(side*.203,-.166,1.42),(0,-.277,1.18),.037,accent,root)
        for z in [.94,1.05,1.16]:ell('button',(0,-.28,z),(.022,.014,.022),'gold',root)
    elif typ=='knit':
        for z in [1.01,1.16,1.30]:arc('knitted stripe',[(-.336,-.145,z),(-.17,-.247,z),(0,-.264,z),(.17,-.247,z),(.336,-.145,z)],.023,accent,root)
    else:
        arc('zipper',[(0,-.22,1.38),(0,-.283,1.11),(0,-.23,.84)],.017,accent,root)
        ell('zip ring',(.018,-.255,1.30),(.026,.018,.046),'gold',root)
def hairstyle(head,style,hair):
    ell('hair back',(0,.081,.099),(.564,.428,.52),hair,head)
    if style in ('coils','crop'):
        for i in range(9):
            a=i*math.tau/9
            ell('curl',(.398*math.cos(a),.265*math.sin(a)-.02,.37+(.065 if i%2 else 0)),(.19,.16,.16 if style=='coils' else .115),hair,head)
        ell('crown',(0,0,.49),(.35,.25,.135),hair,head)
    elif style in ('sweep','quiff','fringe'):
        for i in range(4):
            x=-.38+i*.19
            ell('swept lock',(x,-.287,.305+i*.04),(.18,.16,.235 if style=='quiff' else .16),hair,head,(0,-.67,0))
        ell('sideburn',(-.479,-.17,.145),(.087,.113,.19),hair,head)
    elif style=='bob':
        for x in [-.46,.46]:
            ell('bob',(x,.005,.005),(.165,.295,.375),hair,head,(0,x*.20,0))
        for i in range(3):ell('fringe',(-.29+i*.18,-.286,.39),(.19,.14,.12),hair,head,(0,-.35,0))
    elif style in ('bun','braid'):
        ell('chignon',(.17,.18,.58),(.25,.23,.22),hair,head)
        for x in [-.34,-.15,.04]:ell('part',(x,-.275,.378+x*.11),(.18,.16,.109),hair,head,(0,-.45,0))
        if style=='braid':
            for j in range(4):ell('braid',(.47,-.025,-.04-j*.113),(.105-j*.013,.12-j*.012,.102),hair,head)
def visor(head,style,coat,accent,hair):
    if style in ('round','glasses','rect'):
        for x in [-.205,.205]:
            if style=='rect':
                pts=[(x-.133,-.452,.06),(x-.12,-.452,.16),(x+.11,-.452,.16),(x+.132,-.452,.065),(x+.11,-.452,-.017),(x-.114,-.452,-.017)]
                arc('glasses',pts,.017,'dark',head,True)
            else:oval('eyeglass frame',x,-.456,.067,.145,.116,.018,'dark',head)
        rod('bridge',(-.079,-.46,.089),(.079,-.46,.089),.014,'dark',head)
        for x in [-1,1]:rod('arm',(x*.347,-.423,.089),(x*.512,-.12,.11),.014,'dark',head)
    elif style in ('cap','weather','beanie'):
        ell('cap crown',(0,.01,.367),(.575,.425,.26),coat,head)
        if style=='beanie':
            ell('turned brim',(0,-.014,.266),(.58,.429,.113),accent,head);ell('pom',(0,.018,.642),(.105,.11,.11),accent,head)
        else:
            ell('brim',(0,-.359,.292),(.48 if style=='cap' else .63,.265,.051),accent,head,(.06,0,0))
            ell('cap emblem',(0,-.39,.398),(.067,.029,.053),'cream',head)
    elif style=='headset':
        arc('headband',[(-.53,0,.025),(-.53,-.01,.34),(-.25,-.01,.58),(0,0,.62),(.33,0,.54),(.53,0,.20),(.54,0,.00)],.046,'dark',head)
        for x in [-.545,.545]:ell('earcup',(x,-.012,-.015),(.109,.13,.159),accent,head)
        arc('microphone',[(.61,-.04,-.05),(.58,-.27,-.16),(.36,-.395,-.19)],.021,'dark',head)
        ell('microphone tip',(.345,-.398,-.19),(.064,.037,.036),'dark',head)
def face(head,skin,hair,features,variant,pose):
    dx=(variant%5-2)*.012
    ell('face',(0,-.055,0),(.525+dx,.404,.512-dx*.4),skin,head)
    for x in (-.523,.523):ell('ear',(x,-.014,-.028),(.095,.094,.127),skin,head)
    for sign in (-1,1):
        x=sign*(.191+dx*.5)
        ell('eye',(x,-.417,.058),(.039,.030,(.049 if variant%2 else .043)*(.22 if pose==1 else 1)),'pupil',head)
        if pose!=1:ell('eye glint',(x-.008,-.442,.077),(.010,.008,.010),'white',head)
        arc('brow',[(x-.082,-.405,.175),(x,-.418,.197+(variant%3)*.008),(x+.083,-.399,.172)],.018,hair,head)
        if features=='freckles':
            for j in range(3):
                ell('freckle',(sign*(.27+j*.034),-.377+j*.012,-.077+((j%2)*.024)),(.011,.009,.010),'auburn',head)
    ell('nose',(0,-.446,-.048),(.078+dx*.3,.075,.069),skin,head)
    arc('smile',[(-.105,-.423,-.154),(-.049,-.434,-.179),(.039,-.434,-.180),(.113,-.42,-.146)],.012,'lip',head)
    if features=='moustache':
        for sign in [-1,1]:ell('moustache',(sign*.061,-.448,-.121),(.078,.032,.031),hair,head,(0,sign*-.18,0))
    if features=='beard':
        arc('beard',[(-.437,-.18,-.15),(-.319,-.30,-.31),(0,-.269,-.408),(.319,-.30,-.31),(.437,-.18,-.15)],.06,hair,head)
def prop(obj,p,col):
    # Local +Z up, front faces point towards camera (negative Y).
    if obj in ['folio','book','notebook','calendar','check','map','phone','tablet','badge']:
        palette={'folio':'auburn','book':'plum','notebook':'teal','calendar':'cream','check':'cream','map':'cream','phone':'dark','tablet':'slate','badge':'cream'}
        w,h={'phone':(.225,.335),'map':(.44,.31),'folio':(.43,.29),'tablet':(.37,.33),'badge':(.25,.32)}.get(obj,(.335,.365))
        box('cover',(0,0,0),(w,.066,h),palette[obj],p,.030)
        if obj in ('phone','tablet'):
            box('screen',(0,-.039,.016),(w*.81,.017,h*.72),'mint',p,.015)
            for i in range(2 if obj=='phone' else 3):box('chart',(-w*.26+i*.064,-.052,-.015+i*.020),(.045,.013,.067+i*.040),'teal',p,.004)
        elif obj in ('book','notebook','folio'):
            box('spine',(-w*.38,-.041,0),(.029,.011,h*.92),col,p,.004)
            box('title',(.025,-.041,.033),(w*.45,.011,.029),'cream',p,.005)
        elif obj=='check':
            box('clip',(0,-.043,h*.42),(.15,.028,.052),'slate',p,.009)
            arc('tick',[(-.094,-.046,-.002),(-.029,-.046,-.064),(.097,-.046,.072)],.018,'teal',p)
        elif obj=='map':
            arc('river',[(-.176,-.041,-.06),(-.07,-.04,.08),(.03,-.04,-.01),(.155,-.04,.095)],.016,'blue',p)
        elif obj=='calendar':
            box('header',(0,-.041,.124),(.31,.019,.082),'coral',p,.008)
            for x in [-.084,0,.084]:
                for z in [-.068,.022]:box('day',(x,-.041,z),(.04,.016,.04),'teal',p,.007)
        else:ell('photo',(0,-.045,.04),(.062,.014,.063),'blue',p)
    elif obj in ['lens','pin','key','wrench','mic']:
        rod('handle',(0,0,-.155),(0,0,.08),.046,'gold' if obj=='key' else 'slate',p)
        if obj in ['lens','key','pin']:
            oval('ring',0,-.016,.134,.107,.116,.031,'gold' if obj=='key' else col,p)
            if obj=='key':box('teeth',(.055,-.005,-.111),(.11,.061,.048),'gold',p,.009)
            if obj=='pin':ell('map pin',(0,0,.117),(.075,.039,.078),'coral',p)
        elif obj=='mic':ell('microphone',(0,0,.111),(.085,.062,.105),'slate',p)
        else:arc('jaw',[(-.083,0,.145),(-.071,0,.072),(0,0,.043),(.074,0,.092),(.082,0,.154)],.033,'mint',p)
    elif obj=='shield':
        pts=[(-.159,0,.115),(0,0,.18),(.159,0,.115),(.119,0,-.046),(0,0,-.162),(-.119,0,-.046)]
        m=bpy.data.meshes.new('Escutcheon');m.from_pydata(pts,[],[list(range(len(pts)))]);m.update()
        ob=bpy.data.objects.new('shield plate',m);bpy.context.collection.objects.link(ob);finish(ob,'shield plate',(0,0,0),col,p)
        arc('rim',pts,.027,'gold',p,True);arc('tick',[(-.076,-.023,.01),(-.025,-.023,-.042),(.065,-.023,.059)],.018,'white',p)
    elif obj=='laptop':
        box('laptop',(0,0,.051),(.35,.042,.233),'dark',p,.025)
        box('screen',(0,-.029,.056),(.285,.016,.16),'mint',p,.009)
        box('keyboard',(0,-.064,-.065),(.37,.17,.035),'slate',p,.013)
    elif obj=='toolbox':
        box('toolbox',(0,0,-.014),(.34,.15,.23),'coral',p,.035)
        arc('handle',[(-.087,0,.098),(-.073,0,.156),(.064,0,.156),(.086,0,.098)],.018,'dark',p)
        box('latch',(0,-.083,.022),(.071,.018,.05),'gold',p,.006)
    elif obj=='horn':
        ell('speaker',(.035,0,.04),(.18,.12,.105),'cream',p);ell('rim',(.17,-.014,.05),(.054,.131,.126),'coral',p)
        rod('grip',(-.03,0,-.12),(0,0,.01),.034,'dark',p)
def make(key,pose=0):
    skin,hair,style,feat,coat,accent,typ,acc,carry=CAST[key]
    n=list(CAST).index(key);root=empty(key,(0,0,0))
    head=empty('head',(0,-.002,1.91),root);head.rotation_euler[2]=math.radians((-5,0,7,3)[n%4] + 7*pose);head.rotation_euler[1]=math.radians((-4,-1,3)[n%3]+5*pose)
    if typ=='robot':
        box('housing',(0,0,.95),(.72,.49,.82),coat,root,.18)
        for x in [-.2,.2]:
            box('foot',(x,-.03,.22),(.27,.40,.34),'slate',root,.08)
            rod('arm',(x*1.9,0,1.23),(x*2.35,-.10,.91),.104,'slate',root)
            ell('arm joint',(x*2.38,-.13,.91),(.11,.12,.10),accent,root)
        box('housing',(0,0,-.08),(1.05,.72,.74),coat,head,.18);box('display',(0,-.346,-.065),(.83,.095,.47),'dark',head,.092)
        for x in [-.198,.198]:ell('display eye',(x,-.397,-.04),(.062,.015,.024 if pose==1 else .061),'mint',head)
        arc('pixel smile',[(-.073,-.4,-.17),(0,-.4,-.187),(.073,-.4,-.17)],.014,'gold',head)
        rod('antenna',(.20,.04,.25),(.25,.04,.44),.029,'dark',head);ell('signal',(.25,.04,.45),(.072,.072,.072),'gold',head)
        box('chest badge',(0,-.263,1.10),(.26,.018,.10),'cream',root,.02)
        return root
    outfit(root,typ,coat,accent,skin)
    if acc in ('cap','beanie','weather'):
        ell('hair under hat',(0,.10,.060),(.523,.373,.370),hair,head)
        for side in (-1,1):
            ell('temple',(side*.47,-.025,.075),(.072,.095,.154),hair,head)
        if style=='braid':
            for j in range(4):ell('braid',(.47,-.025,-.04-j*.113),(.105-j*.013,.12-j*.012,.102),hair,head)
    else:
        hairstyle(head,style,hair)
    face(head,skin,hair,feat,n,pose);visor(head,acc,coat,accent,hair)
    for side in [-1,1]:
        pivot=empty('hand_prop' if side==-1 else 'arm_free',(side*.337,-.010,1.31),root)
        if side==-1:
            pivot.rotation_euler[0]=math.radians(-14*pose);pivot.rotation_euler[1]=math.radians(5*pose)
            rod('sleeve',(0,0,0),(side*.108,-.075,-.255),.109,coat,pivot)
            rod('sleeve',(side*.108,-.075,-.255),(side*.153,-.25,-.163),.10,coat,pivot)
            ell('hand',(side*.156,-.275,-.151),(.104,.09,.11),skin,pivot)
            hand=empty('accessory',(side*.16,-.321,-.035),pivot);hand.rotation_euler=(.06,-.12,.08)
            prop(carry,hand,accent)
        else:
            pivot.rotation_euler[1]=math.radians(-(44+n%3*8)*pose);pivot.rotation_euler[0]=math.radians(23*pose)
            rod('upper sleeve',(0,0,0),(.117,-.002,-.238),.112,coat,pivot)
            rod('cuff',(.117,-.002,-.238),(.14,-.098,-.40),.095,coat,pivot)
            ell('hand',(.14,-.104,-.434),(.097,.107,.123),skin,pivot)
    return root
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def setup():
    s=bpy.context.scene
    s.render.engine='CYCLES';s.cycles.samples=36;s.cycles.use_denoising=False;s.cycles.device='CPU'
    s.render.film_transparent=True;s.render.resolution_x=188;s.render.resolution_y=236;s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='8'
    s.world.color=(.38,.38,.38);s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.85,.89,1,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.65
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    def lamp(name,c,p,w,sz):
        li=bpy.data.lights.new(name,'AREA');li.energy=w;li.shape='DISK';li.size=sz;li.color=c
        o=bpy.data.objects.new(name,li);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector((0,0,1.2))-o.location).to_track_quat('-Z','Y').to_euler()
    lamp('softbox',(.99,.88,.77),(-3.3,-4.7,6),430,4);lamp('fill',(.75,.85,1),(3,-3,3),185,3.8);lamp('hair light',(1,.87,.72),(-1,2.4,4.6),340,2.8)
    cam=bpy.data.cameras.new('portrait');cam.type='ORTHO';cam.ortho_scale=2.75
    co=bpy.data.objects.new('Camera',cam);bpy.context.collection.objects.link(co);co.location=(2.65,-9.5,3.32);co.rotation_euler=(Vector((0,0,1.28))-co.location).to_track_quat('-Z','Y').to_euler();s.camera=co
def main():
    args=sys.argv[sys.argv.index('--')+1:];mode,dest,*keys=args;keys=keys or list(CAST)
    clear()
    if mode=='model':
        make(ALIASES.get(keys[0],keys[0]));bpy.ops.export_scene.gltf(filepath=dest,export_format='GLB',export_apply=True);return
    os.makedirs(dest,exist_ok=True)
    for key in keys:
        for frame,pose in enumerate([0,.18,.48,.80,1,.76,.41,.13]):
            path=os.path.join(dest,key+'-'+str(frame)+'.png')
            if os.path.exists(path):continue
            clear();bpy.ops.outliner.orphans_purge(do_recursive=True);setup();make(key,pose)
            bpy.context.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
main()
