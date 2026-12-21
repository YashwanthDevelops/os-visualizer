import os,fcntl
k=os.open('/dev/kvm',os.O_RDWR)
print('KVM API',fcntl.ioctl(k,0xae00,0))
v=fcntl.ioctl(k,0xae01,0)
print('created',v)
os.close(v); os.close(k)
