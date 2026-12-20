import json,struct,numpy as np
T={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}; D={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
class G:
    def __init__(s,p):
        b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]
    def get(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k=T[a['type']]; d=np.frombuffer(s.b,D[a['componentType']],a['count']*k,o).copy()
        if a.get('normalized'): d=d/np.iinfo(D[a['componentType']]).max
        return d.reshape(-1,k) if k>1 else d
