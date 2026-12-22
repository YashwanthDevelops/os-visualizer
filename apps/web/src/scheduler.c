#include <stdio.h>

// The editor supplies n, quantum, id[], arrival[] and burst[] above.
// Print one line per interval. Use process 0 for idle time.
int main(void) {
    int pending[5], queue[64], next = 0, head = 0, tail = 0;
    int time = 0;
    for (int i = 0; i < n; i++) {
        int j = i;
        while (j > 0 && arrival[pending[j-1]] > arrival[i]) {
            pending[j] = pending[j-1];
            j--;
        }
        pending[j] = i;
    }
    while (next < n || head < tail) {
        if (head == tail && arrival[pending[next]] > time) {
            int wake = arrival[pending[next]];
            printf("%d %d 0 0\n", time, wake);
            time = wake;
        }
        while (next < n && arrival[pending[next]] <= time)
            queue[tail++] = pending[next++];
        int p = queue[head++];
        int slice = burst[p] < quantum ? burst[p] : quantum;
        burst[p] -= slice;
        printf("%d %d %d %d\n", time, time + slice, id[p], burst[p]);
        time += slice;
        // Arrivals strictly inside a turn always enter first.
        while (next < n && arrival[pending[next]] < time)
            queue[tail++] = pending[next++];
        if (requeueFirst && burst[p] > 0) queue[tail++] = p;
        while (next < n && arrival[pending[next]] == time)
            queue[tail++] = pending[next++];
        if (!requeueFirst && burst[p] > 0) queue[tail++] = p;
    }
    return 0;
}
